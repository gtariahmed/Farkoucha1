const Coupon = require('../models/Coupon');
const AppError = require('../utils/AppError');
const { round } = require('./pricing');

// Vérifie un code promo pour un sous-total donné. Renvoie { coupon, discount }.
const checkCoupon = async (code, subtotal) => {
  const coupon = await Coupon.findOne({ code: String(code).trim().toUpperCase() });
  if (!coupon || !coupon.isActive) throw new AppError('Code promo invalide.', 400);
  if (coupon.expiresAt && coupon.expiresAt < new Date()) throw new AppError('Ce code promo a expiré.', 400);
  if (coupon.maxUses > 0 && coupon.used >= coupon.maxUses) throw new AppError("Ce code promo n'est plus disponible.", 400);
  if (subtotal < coupon.minOrder) throw new AppError(`Commande minimale de ${coupon.minOrder} TND pour ce code.`, 400);
  const raw = coupon.type === 'percent' ? (subtotal * coupon.value) / 100 : coupon.value;
  return { coupon, discount: round(Math.min(raw, subtotal)) };
};

// Consomme une utilisation de façon atomique (respecte maxUses même en cas de commandes simultanées).
const consumeCoupon = async (coupon) => {
  const r = await Coupon.updateOne(
    { _id: coupon._id, $or: [{ maxUses: 0 }, { $expr: { $lt: ['$used', '$maxUses'] } }] },
    { $inc: { used: 1 } }
  );
  return r.modifiedCount === 1;
};

const refundCoupon = (code) => Coupon.updateOne({ code, used: { $gt: 0 } }, { $inc: { used: -1 } });

module.exports = { checkCoupon, consumeCoupon, refundCoupon };
