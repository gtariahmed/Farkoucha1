const mongoose = require('mongoose');

// Panier d'un utilisateur connecté (le panier invité reste dans le navigateur, puis est fusionné à la connexion).
const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        size: { type: String, required: true },
        color: { type: String, required: true },
        quantity: { type: Number, required: true, min: 1, max: 20 },
      },
    ],
    coupon: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Cart', cartSchema);
