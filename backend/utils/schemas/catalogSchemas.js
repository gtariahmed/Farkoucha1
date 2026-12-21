const { z } = require('zod');
const { objectId } = require('./common');

const categorySchema = z.object({
  name: z.string({ error: 'Nom requis' }).trim().min(2).max(60),
  description: z.string().trim().optional(),
  image: z.string().trim().optional(),
  isActive: z.boolean().optional(),
});

const stockEntry = z.object({
  size: z.string().trim().min(1),
  color: z.string().trim().min(1),
  stock: z.number().int().min(0),
});

const productBase = z.object({
  name: z.string({ error: 'Nom requis' }).trim().min(2).max(120),
  reference: z.string().trim().optional(),
  description: z.string().trim().optional(),
  details: z.array(z.string().trim()).optional(),
  price: z.number({ error: 'Prix requis' }).min(0),
  oldPrice: z.number().min(0).nullable().optional(),
  category: objectId,
  gender: z.enum(['homme', 'femme', 'unisexe']).optional(),
  design: z.enum(['logo', 'graphic', 'graffiti', 'plain']).optional(),
  images: z.array(z.object({ url: z.string(), publicId: z.string().optional() })).optional(),
  sizes: z.array(z.string().trim().min(1)).min(1, 'Au moins une taille'),
  colors: z.array(z.string().trim().min(1)).min(1, 'Au moins une couleur'),
  // matrice de stock : une ligne par taille+couleur
  stockMatrix: z.array(stockEntry).optional(),
  isNewArrival: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

const productSchema = productBase;
const productUpdateSchema = productBase.partial();

module.exports = { categorySchema, productSchema, productUpdateSchema };
