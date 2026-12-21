const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Payment = require('../models/Payment');
const Counter = require('../models/Counter');
const AppError = require('../utils/AppError');
const { resolveLines, subtotalOf } = require('./cart');
const { computeTotals } = require('./pricing');
const { checkCoupon, consumeCoupon, refundCoupon } = require('./coupon');
const { reserveAll, releaseAll } = require('./stock');
const { assertMethod } = require('./payments');

// Fusionne les doublons (même produit/taille/couleur) pour que la vérification de stock soit juste.
const mergeItems = (items) => {
  const map = new Map();
  for (const i of items) {
    const k = `${i.productId || i.product}|${i.size}|${i.color}`;
    const prev = map.get(k);
    map.set(k, prev ? { ...prev, quantity: prev.quantity + i.quantity } : { ...i });
  }
  return [...map.values()];
};

// Crée une commande : vérifie → réserve le stock → enregistre. En cas d'échec, tout est annulé.
const createOrder = async (user, payload) => {
  assertMethod(payload.paymentMethod);

  let raw = payload.items;
  let couponCode = payload.coupon;
  const fromCart = !raw || !raw.length;
  if (fromCart) {
    const cart = await Cart.findOne({ user: user._id });
    raw = cart ? cart.items.map((i) => ({ productId: i.product, size: i.size, color: i.color, quantity: i.quantity })) : [];
    // Le code promo appliqué au panier est repris s'il n'est pas fourni explicitement.
    if (couponCode === undefined && cart && cart.coupon) couponCode = cart.coupon;
  }
  if (!raw.length) throw new AppError('Votre panier est vide.', 400);

  const lines = await resolveLines(mergeItems(raw), { strict: true });
  const subtotal = subtotalOf(lines);

  let coupon = null, discount = 0;
  if (couponCode) ({ coupon, discount } = await checkCoupon(couponCode, subtotal));
  const totals = await computeTotals(subtotal, discount);

  await reserveAll(lines);
  let couponTaken = false;
  try {
    if (coupon) {
      if (!(await consumeCoupon(coupon))) throw new AppError("Ce code promo n'est plus disponible.", 409);
      couponTaken = true;
    }
    const seq = await Counter.next('order');
    const order = await Order.create({
      number: `FK-${String(seq).padStart(6, '0')}`,
      user: user._id,
      items: lines.map((l) => ({ product: l.product, name: l.name, image: l.image, size: l.size, color: l.color, price: l.price, quantity: l.quantity })),
      shippingAddress: { country: 'Tunisie', ...payload.shippingAddress },
      ...totals,
      coupon: coupon ? coupon.code : '',
      paymentMethod: payload.paymentMethod,
      paymentStatus: 'non_paye',
      note: payload.note || '',
      history: [{ status: 'en_attente' }],
    });
    await Payment.create({ order: order._id, user: user._id, method: payload.paymentMethod, amount: order.total, status: 'en_attente' });
    // Le panier n'est vidé que si la commande a été construite à partir de lui.
    if (fromCart) await Cart.updateOne({ user: user._id }, { $set: { items: [], coupon: '' } });
    return order;
  } catch (err) {
    await releaseAll(lines);
    if (couponTaken) await refundCoupon(coupon.code);
    throw err;
  }
};

const NEXT = {
  en_attente: ['confirmee', 'annulee'],
  confirmee: ['expediee', 'livree', 'annulee'],
  expediee: ['livree'],
  livree: [],
  annulee: [],
};

// Change le statut en respectant le cycle de vie. Annulation = remise en stock + code promo rendu.
// La transition est ATOMIQUE : la mise à jour n'a lieu que si la commande est toujours dans l'état lu.
// Sans cela, deux annulations simultanées (client + admin) remettraient le stock et le code promo deux fois.
const changeStatus = async (order, status) => {
  const from = order.status;
  if (!NEXT[from].includes(status)) {
    throw new AppError(`Changement impossible : ${from} → ${status}.`, 400);
  }
  const codPaid = status === 'livree' && order.paymentMethod === 'cod';
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: from },
    {
      $set: { status, ...(codPaid ? { paymentStatus: 'paye' } : {}) },
      $push: { history: { status, at: new Date() } },
    },
    { returnDocument: 'after' }
  );
  if (!updated) throw new AppError("Cette commande vient d'être modifiée. Rechargez la page et réessayez.", 409);

  if (status === 'annulee') {
    await releaseAll(updated.items.map((i) => ({ product: i.product, size: i.size, color: i.color, quantity: i.quantity })));
    if (updated.coupon) await refundCoupon(updated.coupon);
  }
  // Paiement à la livraison : l'argent est encaissé à la remise du colis.
  if (codPaid) await Payment.updateOne({ order: updated._id }, { status: 'paye' });
  return updated;
};

module.exports = { createOrder, changeStatus };
