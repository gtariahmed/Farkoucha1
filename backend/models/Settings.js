const mongoose = require('mongoose');

// Réglages de la boutique (un seul document).
const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },
    shippingFee: { type: Number, default: 8 },
    freeShippingThreshold: { type: Number, default: 200 },
    currency: { type: String, default: 'TND' },
    contactEmail: { type: String, default: '' },
    contactPhone: { type: String, default: '' },
    sizes: { type: [String], default: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
    colors: { type: [String], default: ['Noir', 'Blanc', 'Gris'] },
  },
  { timestamps: true }
);

settingsSchema.statics.get = async function () {
  // Upsert atomique : deux premières requêtes simultanées ne tentent pas de créer deux documents.
  return this.findOneAndUpdate(
    { key: 'main' },
    { $setOnInsert: { key: 'main' } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
};

module.exports = mongoose.model('Settings', settingsSchema);
