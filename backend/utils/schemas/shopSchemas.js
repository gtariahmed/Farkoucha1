const { z } = require('zod');
const { objectId, phone } = require('./common');

const cartItem = z.object({
  productId: objectId,
  size: z.string().trim().min(1, 'Taille requise'),
  color: z.string().trim().min(1, 'Couleur requise'),
  quantity: z.number().int().min(1).max(20),
});

const cartMergeSchema = z.object({ items: z.array(cartItem).max(50) });
const cartQtySchema = z.object({ quantity: z.number().int().min(1).max(20) });
const couponCodeSchema = z.object({ code: z.string().trim().min(1, 'Code requis') });

const orderSchema = z.object({
  items: z.array(cartItem).min(1, 'Panier vide').max(50).optional(), // si absent : panier serveur
  shippingAddress: z.object({
    fullName: z.string().trim().min(2, 'Nom requis'),
    phone,
    street: z.string().trim().min(3, 'Adresse requise'),
    city: z.string().trim().min(2, 'Ville requise'),
    governorate: z.string().trim().optional(),
    postalCode: z.string().trim().optional(),
    country: z.string().trim().optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
  }),
  paymentMethod: z.enum(['cod', 'online']).default('cod'),
  coupon: z.string().trim().optional(),
  note: z.string().trim().max(500).optional(),
});

const reviewSchema = z.object({
  rating: z.number({ error: 'Note requise' }).int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
  // Uniquement des images envoyées via /api/uploads/review (stockage local ou Cloudinary) :
  // pas d'images en base64 dans la base, ni de liens vers des sites tiers.
  photos: z.array(
    z.string().regex(/^(\/uploads\/[\w-]+\.(jpg|png|webp)|https:\/\/res\.cloudinary\.com\/[^\s"'<>]+)$/, 'Photo invalide')
  ).max(4).optional(),
});

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Nom requis'),
  email: z.string().trim().toLowerCase().email('Email invalide'),
  subject: z.string().trim().max(120).optional(),
  message: z.string().trim().min(10, 'Message trop court').max(3000),
});

const couponSchema = z.object({
  code: z.string().trim().min(3).max(30),
  type: z.enum(['percent', 'fixed']),
  value: z.number().min(0),
  minOrder: z.number().min(0).optional(),
  maxUses: z.number().int().min(0).optional(),
  expiresAt: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

const orderStatusSchema = z.object({ status: z.enum(['en_attente', 'confirmee', 'expediee', 'livree', 'annulee']) });
const settingsSchema = z.object({
  shippingFee: z.number().min(0).optional(),
  freeShippingThreshold: z.number().min(0).optional(),
  contactEmail: z.string().trim().optional(),
  contactPhone: z.string().trim().optional(),
  sizes: z.array(z.string().trim().min(1)).optional(),
  colors: z.array(z.string().trim().min(1)).optional(),
});

module.exports = { cartMergeSchema, cartQtySchema, cartItem, couponCodeSchema, orderSchema, reviewSchema, contactSchema, couponSchema, orderStatusSchema, settingsSchema };
