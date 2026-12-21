const User = require('../models/User');
const Address = require('../models/Address');
const Cart = require('../models/Cart');
const Favorite = require('../models/Favorite');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Review = require('../models/Review');
const Message = require('../models/Message');
const Settings = require('../models/Settings');
const AppError = require('../utils/AppError');
const { changeStatus } = require('../services/order');
const { refreshRating } = require('../services/rating');
const { round } = require('../services/pricing');

const dayKey = (d) => d.toISOString().slice(0, 10);

// GET /api/admin/stats : chiffres réels calculés depuis la base
const stats = async (req, res) => {
  // Jours calculés en UTC partout (évite les décalages selon le fuseau du serveur).
  const since = new Date(); since.setUTCDate(since.getUTCDate() - 29); since.setUTCHours(0, 0, 0, 0);
  const [orders, customers, products] = await Promise.all([
    Order.find().select('total status createdAt number user items paymentStatus').sort({ createdAt: -1 }),
    User.countDocuments({ role: 'client' }),
    Product.find().select('name stock sold price isActive images'),
  ]);
  const valid = orders.filter((o) => o.status !== 'annulee');
  const revenue = round(valid.reduce((s, o) => s + o.total, 0));

  const byDay = new Map();
  for (let i = 0; i < 30; i++) { const d = new Date(since); d.setUTCDate(since.getUTCDate() + i); byDay.set(dayKey(d), { date: dayKey(d), revenue: 0, orders: 0 }); }
  valid.filter((o) => o.createdAt >= since).forEach((o) => {
    const row = byDay.get(dayKey(o.createdAt));
    if (row) { row.revenue = round(row.revenue + o.total); row.orders += 1; }
  });

  const byStatus = {};
  Order.STATUSES.forEach((s) => { byStatus[s] = 0; });
  orders.forEach((o) => { byStatus[o.status] += 1; });

  const recent = await Order.find().sort({ createdAt: -1 }).limit(6).populate('user', 'firstName lastName email');
  res.json({
    success: true,
    stats: {
      revenue, ordersCount: orders.length, pendingOrders: byStatus.en_attente, customers,
      productsCount: products.length,
      averageBasket: valid.length ? round(revenue / valid.length) : 0,
      lowStock: products.filter((p) => p.isActive && p.stock <= 5).map((p) => ({ _id: p._id, name: p.name, stock: p.stock })),
      topProducts: [...products].sort((a, b) => b.sold - a.sold).filter((p) => p.sold > 0).slice(0, 5).map((p) => ({ _id: p._id, name: p.name, sold: p.sold })),
      salesByDay: [...byDay.values()],
      ordersByStatus: byStatus,
      recentOrders: recent,
      unreadMessages: await Message.countDocuments({ isRead: false }),
    },
  });
};

const listOrders = async (req, res) => {
  const filter = req.query.status ? { status: String(req.query.status) } : {};
  const orders = await Order.find(filter).sort({ createdAt: -1 }).populate('user', 'firstName lastName email phone');
  res.json({ success: true, orders });
};

const updateOrderStatus = async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Commande introuvable.', 404);
  const updated = await changeStatus(order, req.body.status);
  await updated.populate('user', 'firstName lastName email phone');
  res.json({ success: true, order: updated });
};

const listUsers = async (req, res) => {
  // Totaux calculés par MongoDB en une seule agrégation (au lieu de filtrer toutes les commandes pour chaque client).
  const [users, totals] = await Promise.all([
    User.find().sort({ createdAt: -1 }),
    Order.aggregate([
      { $match: { status: { $ne: 'annulee' } } },
      { $group: { _id: '$user', ordersCount: { $sum: 1 }, totalSpent: { $sum: '$total' } } },
    ]),
  ]);
  const byUser = new Map(totals.map((t) => [String(t._id), t]));
  const out = users.map((u) => {
    const t = byUser.get(String(u._id));
    return { ...u.toJSON(), ordersCount: t ? t.ordersCount : 0, totalSpent: t ? round(t.totalSpent) : 0 };
  });
  res.json({ success: true, users: out });
};

// Active/désactive un compte (on ne peut pas se désactiver soi-même ni un autre admin).
const toggleUser = async (req, res) => {
  const user = await User.findById(req.params.id).select('+refreshTokenHash +adminRefreshTokenHash');
  if (!user) throw new AppError('Utilisateur introuvable.', 404);
  if (user.role === 'admin') throw new AppError("Impossible de modifier un compte administrateur.", 403);
  user.isActive = !user.isActive;
  if (!user.isActive) {
    user.refreshTokenHash = undefined;
    user.adminRefreshTokenHash = undefined;
  }
  await user.save();
  res.json({ success: true, user });
};

const updateUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('Utilisateur introuvable.', 404);
  if (user.role === 'admin') throw new AppError('Impossible de modifier un compte administrateur.', 403);
  if (await User.exists({ email: req.body.email, _id: { $ne: user._id } })) {
    throw new AppError('Cette adresse e-mail est déjà utilisée.', 409);
  }
  Object.assign(user, req.body);
  await user.save();
  res.json({ success: true, user });
};

const deleteUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('Utilisateur introuvable.', 404);
  if (user.role === 'admin') throw new AppError('Impossible de supprimer un compte administrateur.', 403);
  await Promise.all([
    user.deleteOne(),
    Address.deleteMany({ user: user._id }),
    Cart.deleteOne({ user: user._id }),
    Favorite.deleteMany({ user: user._id }),
  ]);
  res.json({ success: true, message: 'Utilisateur supprimé.' });
};

const listReviews = async (req, res) => {
  const reviews = await Review.find().sort({ createdAt: -1 }).populate('user', 'firstName lastName').populate('product', 'name');
  res.json({ success: true, reviews });
};

const toggleReview = async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new AppError('Avis introuvable.', 404);
  review.isApproved = !review.isApproved;
  await review.save();
  await refreshRating(review.product);
  res.json({ success: true, review });
};

const listMessages = async (req, res) => res.json({ success: true, messages: await Message.find().sort({ createdAt: -1 }) });

const readMessage = async (req, res) => {
  const m = await Message.findByIdAndUpdate(req.params.id, { isRead: true }, { returnDocument: 'after' });
  if (!m) throw new AppError('Message introuvable.', 404);
  res.json({ success: true, message: m });
};

const deleteMessage = async (req, res) => {
  const m = await Message.findByIdAndDelete(req.params.id);
  if (!m) throw new AppError('Message introuvable.', 404);
  res.json({ success: true, message: 'Message supprimé.' });
};

const getSettings = async (req, res) => res.json({ success: true, settings: await Settings.get() });

const updateSettings = async (req, res) => {
  const s = await Settings.get();
  Object.assign(s, req.body);
  await s.save();
  res.json({ success: true, settings: s });
};

module.exports = {
  stats, listOrders, updateOrderStatus, listUsers, toggleUser, updateUser, deleteUser, listReviews, toggleReview,
  listMessages, readMessage, deleteMessage, getSettings, updateSettings,
};
