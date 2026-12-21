const Product = require('../models/Product');
const AppError = require('../utils/AppError');

// Réserve le stock d'UNE ligne de façon atomique : la mise à jour n'a lieu que si le stock est suffisant.
// Deux clients qui commandent le dernier article en même temps : un seul réussit.
const reserveLine = async ({ product, size, color, quantity }) => {
  const r = await Product.updateOne(
    { _id: product, isActive: true, variants: { $elemMatch: { size, color, stock: { $gte: quantity } } } },
    { $inc: { 'variants.$.stock': -quantity, stock: -quantity, sold: quantity } }
  );
  return r.modifiedCount === 1;
};

const releaseLine = ({ product, size, color, quantity }) =>
  Product.updateOne(
    { _id: product, variants: { $elemMatch: { size, color } } },
    { $inc: { 'variants.$.stock': quantity, stock: quantity, sold: -quantity } }
  );

// Réserve toutes les lignes ; si l'une échoue, on remet en stock celles déjà réservées (compensation).
const reserveAll = async (lines) => {
  const done = [];
  for (const line of lines) {
    // eslint-disable-next-line no-await-in-loop
    if (!(await reserveLine(line))) {
      await Promise.all(done.map(releaseLine));
      throw new AppError(`Stock insuffisant pour « ${line.name || 'un article'} » (${line.size} / ${line.color}).`, 409);
    }
    done.push(line);
  }
};

const releaseAll = (lines) => Promise.all(lines.map(releaseLine));

module.exports = { reserveAll, releaseAll };
