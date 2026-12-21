const Review = require('../models/Review');
const Product = require('../models/Product');

// Recalcule la note moyenne d'un produit à partir des avis approuvés.
const refreshRating = async (productId) => {
  const reviews = await Review.find({ product: productId, isApproved: true }).select('rating');
  const count = reviews.length;
  const avg = count ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10 : 0;
  await Product.updateOne({ _id: productId }, { ratingAvg: avg, ratingCount: count });
};

module.exports = { refreshRating };
