const Product = require('../models/Product');
const AppError = require('../utils/AppError');

// Transforme des lignes brutes {productId,size,color,quantity} en lignes complètes vérifiées.
// strict=true : lève une erreur si un article est indisponible (commande). Sinon on signale seulement.
const resolveLines = async (raw, { strict = false } = {}) => {
  const ids = [...new Set(raw.map((i) => String(i.productId || i.product)))];
  const products = await Product.find({ _id: { $in: ids } });
  const byId = new Map(products.map((p) => [String(p._id), p]));
  const lines = [];
  for (const r of raw) {
    const p = byId.get(String(r.productId || r.product));
    const variant = p && p.variants.find((v) => v.size === r.size && v.color === r.color);
    let problem = null;
    if (!p || !p.isActive) problem = 'Produit indisponible';
    else if (!variant) problem = 'Variante indisponible';
    else if (variant.stock < r.quantity) problem = variant.stock === 0 ? 'Rupture de stock' : `Stock insuffisant (${variant.stock} restant)`;
    if (problem && strict) throw new AppError(`${p ? p.name : 'Article'} : ${problem}.`, 409);
    lines.push({
      _id: r._id, product: p ? p._id : r.productId || r.product, productSlug: p && p.slug,
      name: p ? p.name : 'Produit supprimé', image: p && p.images[0] ? p.images[0].url : '',
      price: p ? p.price : 0, size: r.size, color: r.color, quantity: r.quantity,
      available: variant ? variant.stock : 0, problem,
    });
  }
  return lines;
};

const subtotalOf = (lines) => Math.round(lines.reduce((s, l) => s + l.price * l.quantity, 0) * 100) / 100;

module.exports = { resolveLines, subtotalOf };
