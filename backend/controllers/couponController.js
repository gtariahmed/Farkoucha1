const Coupon = require('../models/Coupon');
const AppError = require('../utils/AppError');
const { checkCoupon } = require('../services/coupon');

// POST /api/coupons/validate { code, subtotal }
const validateCode = async (req, res) => {
  const subtotal = Number(req.body.subtotal) || 0;
  const { coupon, discount } = await checkCoupon(req.body.code, subtotal);
  res.json({ success: true, code: coupon.code, type: coupon.type, value: coupon.value, discount });
};

const list = async (req, res) => res.json({ success: true, coupons: await Coupon.find().sort({ createdAt: -1 }) });

const create = async (req, res) => {
  if (await Coupon.exists({ code: req.body.code.toUpperCase() })) throw new AppError('Ce code existe déjà.', 409);
  if (req.body.type === 'percent' && req.body.value > 100) throw new AppError('Un pourcentage ne peut pas dépasser 100.', 400);
  const coupon = await Coupon.create(req.body);
  res.status(201).json({ success: true, coupon });
};

const update = async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new AppError('Code introuvable.', 404);
  Object.assign(coupon, req.body);
  // Même règle qu'à la création, appliquée aux valeurs finales (ex. passage de "fixed" à "percent").
  if (coupon.type === 'percent' && coupon.value > 100) throw new AppError('Un pourcentage ne peut pas dépasser 100.', 400);
  await coupon.save();
  res.json({ success: true, coupon });
};

const remove = async (req, res) => {
  const c = await Coupon.findByIdAndDelete(req.params.id);
  if (!c) throw new AppError('Code introuvable.', 404);
  res.json({ success: true, message: 'Code supprimé.' });
};

module.exports = { validateCode, list, create, update, remove };
