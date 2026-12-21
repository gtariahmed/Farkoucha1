const mongoose = require('mongoose');

const STATUSES = ['en_attente', 'confirmee', 'expediee', 'livree', 'annulee'];

const orderSchema = new mongoose.Schema(
  {
    number: { type: String, unique: true, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        name: String, image: String, size: String, color: String,
        price: Number, quantity: Number,
      },
    ],
    shippingAddress: {
      fullName: String, phone: String, street: String, city: String,
      governorate: String, postalCode: String, country: String,
      lat: Number, lng: Number,
    },
    subtotal: { type: Number, required: true },
    shipping: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    coupon: { type: String, default: '' },
    paymentMethod: { type: String, enum: ['cod', 'online'], default: 'cod' },
    paymentStatus: { type: String, enum: ['non_paye', 'paye', 'echoue', 'rembourse'], default: 'non_paye' },
    status: { type: String, enum: STATUSES, default: 'en_attente', index: true },
    history: [{ status: String, at: { type: Date, default: Date.now } }],
    note: { type: String, default: '' },
  },
  { timestamps: true }
);

orderSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model('Order', orderSchema);
