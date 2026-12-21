const Category = require('../models/Category');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const { uniqueSlug } = require('../utils/slugify');
const { deleteImage } = require('../services/upload');

// ---------- Catégories ----------
const listCategories = async (req, res) => {
  const filter = req.user && req.user.role === 'admin' && req.query.all ? {} : { isActive: true };
  res.json({ success: true, categories: await Category.find(filter).sort({ name: 1 }) });
};

const createCategory = async (req, res) => {
  const slug = await uniqueSlug(Category, req.body.name);
  const category = await Category.create({ ...req.body, slug });
  res.status(201).json({ success: true, category });
};

const updateCategory = async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new AppError('Catégorie introuvable.', 404);
  if (req.body.name && req.body.name !== category.name) category.slug = await uniqueSlug(Category, req.body.name, category._id);
  Object.assign(category, req.body);
  await category.save();
  res.json({ success: true, category });
};

const deleteCategory = async (req, res) => {
  if (await Product.exists({ category: req.params.id })) throw new AppError('Impossible : des produits utilisent cette catégorie.', 409);
  const c = await Category.findByIdAndDelete(req.params.id);
  if (!c) throw new AppError('Catégorie introuvable.', 404);
  res.json({ success: true, message: 'Catégorie supprimée.' });
};

// ---------- Produits ----------
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Construit les variantes taille × couleur ; le stock vient de la matrice envoyée (0 par défaut).
const buildVariants = (sizes, colors, matrix = [], previous = []) => {
  const stockOf = (size, color) => {
    const m = matrix.find((x) => x.size === size && x.color === color);
    if (m) return m.stock;
    const old = previous.find((v) => v.size === size && v.color === color);
    return old ? old.stock : 0;
  };
  return sizes.flatMap((size) => colors.map((color) => ({ size, color, stock: stockOf(size, color) })));
};

// GET /api/products
const listProducts = async (req, res) => {
  const q = req.query;
  const filter = { isActive: true };
  if (q.category) {
    const cat = await Category.findOne({ $or: [{ slug: String(q.category) }, ...(/^[a-f\d]{24}$/i.test(q.category) ? [{ _id: q.category }] : [])] });
    filter.category = cat ? cat._id : null;
  }
  if (q.gender) filter.gender = String(q.gender);
  if (q.q) filter.name = { $regex: escapeRegex(String(q.q)), $options: 'i' };
  // Les bornes non numériques (?maxPrice=abc) sont ignorées au lieu de produire un filtre NaN.
  const minPrice = Number.parseFloat(q.minPrice);
  const maxPrice = Number.parseFloat(q.maxPrice);
  if (Number.isFinite(minPrice) || Number.isFinite(maxPrice)) {
    filter.price = {};
    if (Number.isFinite(minPrice)) filter.price.$gte = minPrice;
    if (Number.isFinite(maxPrice)) filter.price.$lte = maxPrice;
  }
  if (q.size || q.color) {
    filter.variants = {
      $elemMatch: {
        ...(q.size ? { size: String(q.size) } : {}),
        ...(q.color ? { color: String(q.color) } : {}),
        stock: { $gt: 0 },
      },
    };
  }
  if (q.isNew === 'true' || q.isNewArrival === 'true') filter.isNewArrival = true;
  if (q.featured === 'true') filter.isFeatured = true;
  if (q.inStock === 'true') filter.stock = { $gt: 0 };

  const sorts = { newest: { createdAt: -1 }, 'price-asc': { price: 1 }, 'price-desc': { price: -1 }, popular: { sold: -1 }, rating: { ratingAvg: -1 } };
  const sort = sorts[q.sort] || sorts.newest;
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(60, Math.max(1, parseInt(q.limit, 10) || 12));

  const [total, products] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).populate('category', 'name slug'),
  ]);
  res.json({ success: true, products, total, page, pages: Math.ceil(total / limit) || 1 });
};

// GET /api/products/:idOrSlug
const getProduct = async (req, res) => {
  const { id } = req.params;
  const isId = /^[a-f\d]{24}$/i.test(id);
  const product = await Product.findOne(isId ? { _id: id } : { slug: id }).populate('category', 'name slug');
  const isAdmin = req.user && req.user.role === 'admin';
  if (!product || (!product.isActive && !isAdmin)) throw new AppError('Produit introuvable.', 404);
  res.json({ success: true, product });
};

const prepare = async (body, previous) => {
  const data = { ...body };
  if (data.category && !(await Category.exists({ _id: data.category }))) throw new AppError('Catégorie inconnue.', 400);
  const sizes = data.sizes || (previous && previous.sizes);
  const colors = data.colors || (previous && previous.colors);
  if (sizes && colors) data.variants = buildVariants(sizes, colors, data.stockMatrix, previous ? previous.variants : []);
  delete data.stockMatrix;
  return data;
};

const createProduct = async (req, res) => {
  const data = await prepare(req.body);
  data.slug = await uniqueSlug(Product, data.name);
  const product = new Product(data);
  product.recomputeStock();
  await product.save();
  res.status(201).json({ success: true, product });
};

const updateProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Produit introuvable.', 404);
  const data = await prepare(req.body, product);
  if (data.name && data.name !== product.name) product.slug = await uniqueSlug(Product, data.name, product._id);
  Object.assign(product, data);
  product.recomputeStock();
  await product.save();
  res.json({ success: true, product });
};

// Un produit déjà commandé est désactivé (conservé pour l'historique) ; sinon supprimé.
const deleteProduct = async (req, res) => {
  const Order = require('../models/Order');
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Produit introuvable.', 404);
  if (await Order.exists({ 'items.product': product._id })) {
    product.isActive = false;
    await product.save();
    return res.json({ success: true, message: 'Produit déjà commandé : il a été désactivé (historique conservé).', archived: true });
  }
  await Promise.all(product.images.map((i) => deleteImage(i.publicId)));
  await product.deleteOne();
  res.json({ success: true, message: 'Produit supprimé.' });
};

// GET /api/admin/products : tous les produits, y compris désactivés
const adminListProducts = async (req, res) => {
  const filter = req.query.q ? { name: { $regex: escapeRegex(String(req.query.q)), $options: 'i' } } : {};
  const products = await Product.find(filter).sort({ createdAt: -1 }).populate('category', 'name slug');
  res.json({ success: true, products, total: products.length });
};

module.exports = {
  listCategories, createCategory, updateCategory, deleteCategory,
  listProducts, getProduct, createProduct, updateProduct, deleteProduct, adminListProducts,
};
