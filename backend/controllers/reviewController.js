const Review = require('../models/Review');
const Order = require('../models/Order');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const { refreshRating } = require('../services/rating');

const listAll = async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(60, Math.max(1, Number.parseInt(req.query.limit, 10) || 4));
  const resultLimit = Math.min(page * limit, 60);
  const sort = req.query.sort === 'top' ? { rating: -1, createdAt: -1 } : { createdAt: -1 };
  const filter = { isApproved: true };
  const [reviews, total, counts] = await Promise.all([
    Review.find(filter).sort(sort).limit(resultLimit).populate('user', 'firstName lastName').populate('product', 'name'),
    Review.countDocuments(filter),
    Review.aggregate([{ $match: filter }, { $group: { _id: '$rating', total: { $sum: 1 } } }]),
  ]);
  const count = Object.fromEntries([1, 2, 3, 4, 5].map((rating) => [
    rating,
    counts.find((item) => item._id === rating)?.total || 0,
  ]));
  const average = total
    ? Object.entries(count).reduce((sum, [rating, totalForRating]) => sum + Number(rating) * totalForRating, 0) / total
    : 0;
  const items = reviews.map((review) => ({
    _id: review._id,
    rating: review.rating,
    comment: review.comment,
    photos: review.photos,
    createdAt: review.createdAt,
    name: review.user ? `${review.user.firstName} ${review.user.lastName}` : 'Client',
    product: review.product?.name || 'Produit',
    verified: true,
  }));
  res.json({ success: true, reviews: items, total, average, count, hasMore: resultLimit < total && resultLimit < 60 });
};

const forProduct = async (req, res) => {
  const reviews = await Review.find({ product: req.params.productId, isApproved: true }).sort({ createdAt: -1 }).populate('user', 'firstName lastName');
  const list = reviews.map((r) => ({
    _id: r._id, rating: r.rating, comment: r.comment, photos: r.photos, createdAt: r.createdAt,
    author: r.user ? `${r.user.firstName} ${r.user.lastName.charAt(0)}.` : 'Client',
  }));
  res.json({ success: true, reviews: list });
};

// Seuls les clients qui ont reçu le produit peuvent le noter (avis vérifiés).
const create = async (req, res) => {
  const { productId } = req.params;
  if (!(await Product.exists({ _id: productId }))) throw new AppError('Produit introuvable.', 404);
  const bought = await Order.exists({ user: req.user._id, status: 'livree', 'items.product': productId });
  if (!bought) throw new AppError('Vous pouvez noter ce produit après sa livraison.', 403);
  if (await Review.exists({ product: productId, user: req.user._id })) throw new AppError('Vous avez déjà noté ce produit.', 409);
  const review = await Review.create({ ...req.body, product: productId, user: req.user._id });
  await refreshRating(productId);
  res.status(201).json({ success: true, review });
};

const remove = async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new AppError('Avis introuvable.', 404);
  if (String(review.user) !== String(req.user._id) && req.user.role !== 'admin') throw new AppError('Accès refusé.', 403);
  await review.deleteOne();
  await refreshRating(review.product);
  res.json({ success: true, message: 'Avis supprimé.' });
};

module.exports = { listAll, forProduct, create, remove };
