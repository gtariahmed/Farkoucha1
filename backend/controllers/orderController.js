const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const { createOrder, changeStatus } = require('../services/order');

const create = async (req, res) => {
  const order = await createOrder(req.user, req.body);
  res.status(201).json({ success: true, order });
};

const myOrders = async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, orders });
};

// Un client ne voit que SES commandes (un admin peut tout voir).
const getOrder = async (req, res) => {
  const order = await Order.findById(req.params.id);
  const mine = order && (String(order.user) === String(req.user._id) || req.user.role === 'admin');
  if (!mine) throw new AppError('Commande introuvable.', 404);
  res.json({ success: true, order });
};

// Le client ne peut annuler que tant que la commande est « en attente ».
const cancelMine = async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new AppError('Commande introuvable.', 404);
  if (order.status !== 'en_attente') throw new AppError("Cette commande ne peut plus être annulée. Contactez-nous.", 400);
  res.json({ success: true, order: await changeStatus(order, 'annulee') });
};

module.exports = { create, myOrders, getOrder, cancelMine };
