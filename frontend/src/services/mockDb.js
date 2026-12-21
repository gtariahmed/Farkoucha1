// Base de données simulée (localStorage) utilisée tant que VITE_USE_MOCK=true.
// Elle respecte la même forme de données que l'API Express/MongoDB future.

const KEY = 'fk_db_v1';
const delay = (ms = 220) => new Promise((r) => setTimeout(r, ms));

export const COLORS = [
  { name: 'Noir', hex: '#111113' },
  { name: 'Anthracite', hex: '#3b3d42' },
  { name: 'Gris', hex: '#8c8f95' },
  { name: 'Blanc', hex: '#ececee' },
];
const col = (...names) => COLORS.filter((c) => names.includes(c.name));

const SIZES_CLOTHES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

const id = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

const seedProducts = () => [
  { name: 'T-shirt Essential', category: 'tshirts', type: 'tshirt', design: 'logo', price: 89, rating: 4.8, reviewsCount: 124, stock: 45, colors: col('Noir', 'Anthracite', 'Blanc'), sizes: SIZES_CLOTHES, description: "T-shirt en coton premium avec une coupe oversize et un logo FARKOUCHA brodé. Confort, qualité et style réunis dans une seule pièce." },
  { name: 'T-shirt Graphic', category: 'tshirts', type: 'tshirt', design: 'graphic', price: 99, rating: 4.7, reviewsCount: 98, stock: 32, colors: col('Noir', 'Blanc', 'Gris'), sizes: SIZES_CLOTHES, description: 'T-shirt oversize imprimé graphique dans le dos, coton épais 240 g/m² pour une tenue parfaite.' },
  { name: 'Hoodie Signature', category: 'hoodies', type: 'hoodie', design: 'logo', price: 149, rating: 4.9, reviewsCount: 87, stock: 23, colors: col('Noir', 'Anthracite', 'Blanc'), sizes: SIZES_CLOTHES, description: 'Hoodie épais en molleton brossé, capuche doublée et broderie signature sur la poitrine.' },
  { name: 'Sweatshirt Minimal', category: 'sweatshirts', type: 'sweat', design: 'logo', price: 129, rating: 4.6, reviewsCount: 54, stock: 12, colors: col('Gris', 'Noir', 'Anthracite'), sizes: SIZES_CLOTHES, description: 'Sweatshirt à col rond, coupe droite et finitions minimalistes. Le basique premium du vestiaire.' },
  { name: 'Casquette Classic', category: 'casquettes', type: 'cap', design: 'logo', price: 69, rating: 4.8, reviewsCount: 61, stock: 78, colors: col('Noir', 'Anthracite', 'Blanc'), sizes: ['Unique'], description: 'Casquette 6 panneaux en coton, logo brodé et fermeture réglable.' },
  { name: 'T-shirt Logo', category: 'tshirts', type: 'tshirt', design: 'logo', price: 89, rating: 4.7, reviewsCount: 73, stock: 40, colors: col('Blanc', 'Noir', 'Gris'), sizes: SIZES_CLOTHES, description: 'Le t-shirt logo FARKOUCHA, coupe boxy et coton peigné ultra doux.' },
  { name: 'Hoodie Graffiti', category: 'hoodies', type: 'hoodie', design: 'graffiti', price: 159, rating: 4.9, reviewsCount: 45, stock: 18, colors: col('Noir', 'Blanc', 'Gris'), sizes: SIZES_CLOTHES, description: "Hoodie à imprimé graffiti inspiré de l'art urbain. Édition limitée." },
  { name: 'T-shirt Oversize', category: 'tshirts', type: 'tshirt', design: 'plain', price: 99, rating: 4.5, reviewsCount: 39, stock: 55, colors: col('Blanc', 'Noir', 'Gris'), sizes: SIZES_CLOTHES, description: 'Coupe très ample, épaules tombantes et col côtelé renforcé.' },
  { name: 'Casquette F', category: 'casquettes', type: 'cap', design: 'logo', price: 69, rating: 4.6, reviewsCount: 33, stock: 64, colors: col('Noir', 'Gris', 'Anthracite'), sizes: ['Unique'], description: 'Casquette structurée avec le « F » FARKOUCHA brodé sur le devant.' },
].map((p, i) => ({ ...p, _id: `p${i + 1}`, createdAt: new Date(Date.now() - i * 864e5).toISOString() }));

const seedUsers = () => [
  { _id: 'u1', name: 'Admin FARKOUCHA', email: 'admin@farkoucha.com', password: 'admin123', role: 'admin', phone: '+216 25 311 384', addresses: [] },
  { _id: 'u2', name: 'Ahmed Aladi', email: 'ahmed@farkoucha.com', password: 'user1234', role: 'user', phone: '+216 25 311 384', addresses: [{ _id: 'a1', label: 'Domicile', fullName: 'Ahmed Aladi', phone: '+216 25 311 384', address: '12 rue de la Liberté', city: 'Ariana', zip: '2080' }] },
  { _id: 'u3', name: 'Sami Khelifi', email: 'sami@example.com', password: 'user1234', role: 'user', phone: '+216 22 000 111', addresses: [] },
  { _id: 'u4', name: 'Amina Mansouri', email: 'amina@example.com', password: 'user1234', role: 'user', phone: '+216 55 123 456', addresses: [] },
];

const seedOrders = (products) => {
  const mk = (n, userId, daysAgo, items, status) => {
    const lines = items.map(([pi, size, color, qty]) => {
      const p = products[pi];
      return { product: p._id, name: p.name, size, color, qty, price: p.price, type: p.type, design: p.design };
    });
    const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
    return {
      _id: `o${n}`, number: `FK${10000 + n}`, user: userId, items: lines, subtotal, shipping: 10, total: subtotal + 10, status,
      paymentMethod: n % 2 ? 'cod' : 'online',
      address: { fullName: 'Client', phone: '+216 20 000 000', address: 'Adresse', city: 'Tunis', zip: '1000' },
      createdAt: new Date(Date.now() - daysAgo * 864e5).toISOString(),
    };
  };
  return [
    mk(1, 'u2', 0, [[0, 'M', 'Noir', 1], [2, 'L', 'Noir', 1]], 'En cours'),
    mk(2, 'u3', 1, [[1, 'L', 'Blanc', 2]], 'En cours'),
    mk(3, 'u2', 2, [[2, 'M', 'Noir', 1], [4, 'Unique', 'Noir', 1]], 'Livré'),
    mk(4, 'u4', 3, [[6, 'S', 'Noir', 1]], 'Livré'),
    mk(5, 'u3', 4, [[3, 'L', 'Gris', 1], [5, 'M', 'Blanc', 1]], 'Livré'),
    mk(6, 'u4', 5, [[7, 'M', 'Blanc', 2], [8, 'Unique', 'Noir', 1]], 'Livré'),
    mk(7, 'u2', 6, [[0, 'L', 'Noir', 2]], 'Livré'),
  ];
};

const seedReviews = () => [
  { _id: 'r1', name: 'Sami K.', email: 'sami@example.com', product: 'T-shirt Graphic', rating: 5, comment: "Qualité incroyable, le tissu est épais et la coupe oversize est parfaite. Livraison rapide.", verified: true, photos: [], createdAt: new Date(Date.now() - 3 * 864e5).toISOString() },
  { _id: 'r2', name: 'Amina M.', email: 'amina@example.com', product: 'Hoodie Signature', rating: 5, comment: 'Le hoodie est ultra confortable, la broderie est très propre. Je recommande à 100 %.', verified: true, photos: [], createdAt: new Date(Date.now() - 6 * 864e5).toISOString() },
  { _id: 'r3', name: 'Yassine B.', email: 'yassine@example.com', product: 'Casquette Classic', rating: 4, comment: 'Belle casquette, finitions soignées. Un peu rigide au début mais elle se forme vite.', verified: true, photos: [], createdAt: new Date(Date.now() - 9 * 864e5).toISOString() },
  { _id: 'r4', name: 'Nour H.', email: 'nour@example.com', product: 'Sweatshirt Minimal', rating: 5, comment: 'Mon sweat préféré, doux et bien coupé. Il garde sa forme après lavage.', verified: false, photos: [], createdAt: new Date(Date.now() - 12 * 864e5).toISOString() },
  { _id: 'r5', name: 'Karim T.', email: 'karim@example.com', product: 'T-shirt Essential', rating: 4, comment: 'Très bon rapport qualité/prix. Je prendrai une taille en dessous la prochaine fois.', verified: true, photos: [], createdAt: new Date(Date.now() - 15 * 864e5).toISOString() },
  { _id: 'r6', name: 'Rim S.', email: 'rim@example.com', product: 'Hoodie Graffiti', rating: 5, comment: "L'imprimé est magnifique, tout le monde me demande où je l'ai acheté.", verified: true, photos: [], createdAt: new Date(Date.now() - 20 * 864e5).toISOString() },
  { _id: 'r7', name: 'Omar L.', email: 'omar@example.com', product: 'T-shirt Logo', rating: 3, comment: 'Bien mais la livraison a pris un peu plus de temps que prévu.', verified: false, photos: [], createdAt: new Date(Date.now() - 25 * 864e5).toISOString() },
];

const seed = () => {
  const products = seedProducts();
  return {
    products,
    users: seedUsers(),
    orders: seedOrders(products),
    reviews: seedReviews(),
    messages: [],
    categories: [
      { _id: 'c1', name: 'T-shirts', slug: 'tshirts' },
      { _id: 'c2', name: 'Hoodies', slug: 'hoodies' },
      { _id: 'c3', name: 'Sweatshirts', slug: 'sweatshirts' },
      { _id: 'c4', name: 'Casquettes', slug: 'casquettes' },
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Unique'],
    colors: COLORS,
    settings: { storeName: 'FARKOUCHA', email: 'support@farkoucha.com', phone: '+216 25 311 384', shipping: 10, hours: 'Lun - Sam : 09h00 - 19h00' },
  };
};

export const read = () => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  const db = seed();
  localStorage.setItem(KEY, JSON.stringify(db));
  return db;
};

export const write = (db) => {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* quota */ }
};

export const newId = id;
export const wait = delay;

export class ApiError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
