const mongoose = require('mongoose');

// Trace d'un paiement. AUCUNE donnée de carte n'est stockée : seulement la référence du prestataire.
const paymentSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    method: { type: String, enum: ['cod', 'online'], required: true },
    provider: { type: String, default: '' },
    providerRef: { type: String, default: '' },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'TND' },
    status: { type: String, enum: ['en_attente', 'paye', 'echoue', 'rembourse'], default: 'en_attente' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);
