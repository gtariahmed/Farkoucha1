const mongoose = require('mongoose');

// Une variante = une taille + une couleur avec son propre stock.
const variantSchema = new mongoose.Schema(
  {
    size: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    stock: { type: Number, required: true, min: [0, 'Stock négatif impossible'], default: 0 },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Le nom est obligatoire'], trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    reference: { type: String, trim: true, unique: true, sparse: true },
    description: { type: String, trim: true, default: '' },
    details: { type: [String], default: [] },
    price: { type: Number, required: [true, 'Le prix est obligatoire'], min: [0, 'Prix invalide'] },
    oldPrice: { type: Number, min: 0, default: null },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: [true, 'La catégorie est obligatoire'], index: true },
    gender: { type: String, enum: ['homme', 'femme', 'unisexe'], default: 'unisexe' },
    design: { type: String, enum: ['logo', 'graphic', 'graffiti', 'plain'], default: 'logo' },
    images: { type: [{ url: String, publicId: String }], default: [] },
    sizes: { type: [String], default: [] },
    colors: { type: [String], default: [] },
    variants: { type: [variantSchema], default: [] },
    stock: { type: Number, default: 0, min: 0 }, // total = somme des variantes
    isNewArrival: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    sold: { type: Number, default: 0 },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text' });

// Recalcule le stock total à partir des variantes.
productSchema.methods.recomputeStock = function () {
  this.stock = this.variants.reduce((s, v) => s + v.stock, 0);
};

module.exports = mongoose.model('Product', productSchema);
