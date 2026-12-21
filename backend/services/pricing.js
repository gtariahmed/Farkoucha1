const Settings = require('../models/Settings');

const round = (n) => Math.round(n * 100) / 100;

// Calcule sous-total, remise, livraison et total. Le serveur décide : jamais le navigateur.
const computeTotals = async (subtotal, discount = 0) => {
  const s = await Settings.get();
  const after = Math.max(0, subtotal - discount);
  const shipping = subtotal === 0 || after >= s.freeShippingThreshold ? 0 : s.shippingFee;
  return { subtotal: round(subtotal), discount: round(discount), shipping: round(shipping), total: round(after + shipping) };
};

module.exports = { computeTotals, round };
