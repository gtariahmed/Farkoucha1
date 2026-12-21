const Favorite = require('../models/Favorite');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');

const list = async (req, res) => {
  const favs = await Favorite.find({ user: req.user._id }).sort({ createdAt: -1 }).populate({ path: 'product', populate: { path: 'category', select: 'name slug' } });
  res.json({ success: true, products: favs.map((f) => f.product).filter((p) => p && p.isActive) });
};

const add = async (req, res) => {
  if (!(await Product.exists({ _id: req.params.productId, isActive: true }))) throw new AppError('Produit introuvable.', 404);
  if (!(await Favorite.exists({ user: req.user._id, product: req.params.productId }))) {
    await Favorite.create({ user: req.user._id, product: req.params.productId });
  }
  res.status(201).json({ success: true, message: 'Ajouté aux favoris.' });
};

const remove = async (req, res) => {
  await Favorite.deleteOne({ user: req.user._id, product: req.params.productId });
  res.json({ success: true, message: 'Retiré des favoris.' });
};

// Identifiants seulement (pour afficher les cœurs remplis sur la boutique)
const ids = async (req, res) => {
  const favs = await Favorite.find({ user: req.user._id }).select('product');
  res.json({ success: true, ids: favs.map((f) => String(f.product)) });
};

module.exports = { list, add, remove, ids };
