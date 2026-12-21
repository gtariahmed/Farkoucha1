// Remplit la base avec le catalogue de démonstration FARKOUCHA (catégories, produits, réglages).
// Usage : npm run seed          (n'ajoute rien si des produits existent déjà)
//         npm run seed -- --reset   (vide catégories/produits puis recrée le catalogue)
// Aucun faux client, aucune fausse commande, aucun faux avis n'est créé.
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Settings = require('../models/Settings');
const { slugify } = require('../utils/slugify');

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const CATEGORIES = [
  { name: 'T-shirts', description: 'Coupes oversize et basiques premium.' },
  { name: 'Hoodies', description: 'Molleton épais, broderies soignées.' },
  { name: 'Sweatshirts', description: 'Le basique chaud du vestiaire.' },
  { name: 'Casquettes', description: 'Casquettes brodées FARKOUCHA.' },
];
const P = (name, cat, price, colors, description, extra = {}) => ({ name, cat, price, colors, description, sizes: cat === 'Casquettes' ? ['Unique'] : SIZES, ...extra });
const PRODUCTS = [
  P('T-shirt Essential', 'T-shirts', 89, ['Noir', 'Anthracite', 'Blanc'], 'T-shirt en coton premium, coupe oversize et logo FARKOUCHA brodé.', { isFeatured: true, isNewArrival: true }),
  P('T-shirt Graphic', 'T-shirts', 99, ['Noir', 'Blanc', 'Gris'], 'T-shirt oversize imprimé graphique dans le dos, coton épais 240 g/m².', { isNewArrival: true }),
  P('Hoodie Signature', 'Hoodies', 149, ['Noir', 'Anthracite', 'Blanc'], 'Hoodie en molleton brossé, capuche doublée et broderie signature.', { isFeatured: true }),
  P('Sweatshirt Minimal', 'Sweatshirts', 129, ['Gris', 'Noir', 'Anthracite'], 'Sweatshirt col rond, coupe droite, finitions minimalistes.'),
  P('Casquette Classic', 'Casquettes', 69, ['Noir', 'Anthracite', 'Blanc'], 'Casquette 6 panneaux en coton, logo brodé, fermeture réglable.', { isFeatured: true }),
  P('T-shirt Logo', 'T-shirts', 89, ['Blanc', 'Noir', 'Gris'], 'Le t-shirt logo FARKOUCHA, coupe boxy et coton peigné ultra doux.'),
  P('Hoodie Graffiti', 'Hoodies', 159, ['Noir', 'Blanc', 'Gris'], "Hoodie à imprimé graffiti inspiré de l'art urbain. Édition limitée.", { isNewArrival: true }),
  P('T-shirt Oversize', 'T-shirts', 99, ['Blanc', 'Noir', 'Gris'], 'Coupe très ample, épaules tombantes et col côtelé renforcé.'),
  P('Casquette F', 'Casquettes', 69, ['Noir', 'Gris', 'Anthracite'], 'Casquette structurée avec le « F » FARKOUCHA brodé.'),
];

(async () => {
  await connectDB();
  const reset = process.argv.includes('--reset');
  if (!reset && (await Product.countDocuments())) {
    console.log('ℹ️  Des produits existent déjà : rien à faire (utilisez --reset pour recréer).');
  } else {
    if (reset) { await Product.deleteMany({}); await Category.deleteMany({}); }
    const cats = {};
    for (const c of CATEGORIES) cats[c.name] = await Category.create({ ...c, slug: slugify(c.name) });
    for (const p of PRODUCTS) {
      const variants = p.sizes.flatMap((size) => p.colors.map((color) => ({ size, color, stock: 10 })));
      const doc = new Product({
        name: p.name, slug: slugify(p.name), reference: `FK-${slugify(p.name).toUpperCase()}`,
        description: p.description, price: p.price, category: cats[p.cat]._id,
        sizes: p.sizes, colors: p.colors, variants, isFeatured: !!p.isFeatured, isNewArrival: !!p.isNewArrival,
      });
      doc.recomputeStock();
      await doc.save();
    }
    console.log(`✅ ${CATEGORIES.length} catégories et ${PRODUCTS.length} produits créés (stock 10 par variante, modifiable dans l'admin).`);
  }
  await Settings.get();
  await mongoose.disconnect();
})().catch((e) => { console.error('❌', e.message); process.exit(1); });
