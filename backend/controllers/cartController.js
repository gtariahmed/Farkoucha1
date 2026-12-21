const Cart = require('../models/Cart');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const { resolveLines, subtotalOf } = require('../services/cart');
const { checkCoupon } = require('../services/coupon');
const { computeTotals } = require('../services/pricing');

const getOrCreate = async (userId) => (await Cart.findOne({ user: userId })) || Cart.create({ user: userId, items: [] });

// Réponse standard : lignes complètes + totaux calculés par le serveur.
const view = async (cart) => {
  const lines = await resolveLines(cart.items.map((i) => ({ _id: i._id, productId: i.product, size: i.size, color: i.color, quantity: i.quantity })));
  const subtotal = subtotalOf(lines);
  let discount = 0, couponError = null;
  if (cart.coupon) {
    try { ({ discount } = await checkCoupon(cart.coupon, subtotal)); } catch (e) { couponError = e.message; }
  }
  const totals = await computeTotals(subtotal, discount);
  return { success: true, cart: { items: lines, coupon: couponError ? '' : cart.coupon, couponError, ...totals } };
};

const getCart = async (req, res) => res.json(await view(await getOrCreate(req.user._id)));

// Ajoute (ou augmente) une ligne, sans dépasser le stock disponible.
const addOrIncrease = async (cart, { productId, size, color, quantity }) => {
  const p = await Product.findById(productId);
  const v = p && p.isActive && p.variants.find((x) => x.size === size && x.color === color);
  if (!v) throw new AppError('Article indisponible dans cette taille/couleur.', 400);
  if (v.stock < 1) throw new AppError('Rupture de stock pour cette variante.', 409);
  const line = cart.items.find((i) => String(i.product) === String(productId) && i.size === size && i.color === color);
  const wanted = Math.min((line ? line.quantity : 0) + quantity, 20, v.stock);
  if (line) line.quantity = wanted; else cart.items.push({ product: productId, size, color, quantity: wanted });
};

const addItem = async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  await addOrIncrease(cart, req.body);
  await cart.save();
  res.status(201).json(await view(cart));
};

const updateItem = async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  const line = cart.items.id(req.params.itemId);
  if (!line) throw new AppError('Ligne introuvable.', 404);
  const p = await Product.findById(line.product);
  const v = p && p.variants.find((x) => x.size === line.size && x.color === line.color);
  if (!v || v.stock < 1) throw new AppError('Article indisponible.', 409);
  line.quantity = Math.min(req.body.quantity, v.stock);
  await cart.save();
  res.json(await view(cart));
};

const removeItem = async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  const line = cart.items.id(req.params.itemId);
  if (!line) throw new AppError('Ligne introuvable.', 404);
  line.deleteOne();
  await cart.save();
  res.json(await view(cart));
};

const clearCart = async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  cart.items = []; cart.coupon = '';
  await cart.save();
  res.json(await view(cart));
};

// POST /api/cart/merge : à la connexion, on ajoute le panier invité au panier du compte.
const mergeCart = async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  for (const item of req.body.items) {
    try { await addOrIncrease(cart, item); } catch { /* article devenu indisponible : ignoré */ }
  }
  await cart.save();
  res.json(await view(cart));
};

const applyCoupon = async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  const lines = await resolveLines(cart.items.map((i) => ({ productId: i.product, size: i.size, color: i.color, quantity: i.quantity })));
  const { coupon } = await checkCoupon(req.body.code, subtotalOf(lines));
  cart.coupon = coupon.code;
  await cart.save();
  res.json(await view(cart));
};

const removeCoupon = async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  cart.coupon = '';
  await cart.save();
  res.json(await view(cart));
};

module.exports = { getCart, addItem, updateItem, removeItem, clearCart, mergeCart, applyCoupon, removeCoupon };
