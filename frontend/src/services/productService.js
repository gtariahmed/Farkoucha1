import api, { adminApi, USE_MOCK } from './api';
import { read, write, wait, newId, ApiError, COLORS } from './mockDb';

const typeFromCategory = (category) => {
  const slug = ((typeof category === 'object' ? category?.slug : category) || '').replace(/[^a-z]/gi, '').toLowerCase();
  if (slug === 'hoodies') return 'hoodie';
  if (slug === 'sweatshirts') return 'sweat';
  if (slug === 'casquettes') return 'cap';
  return 'tshirt';
};
const CATEGORY_ALIASES = { tshirts: 't-shirts' };

const colorValue = (color) => {
  if (typeof color !== 'string') return color;
  return COLORS.find((entry) => entry.name.toLowerCase() === color.toLowerCase()) || { name: color, hex: '#444444' };
};

export const normalizeProduct = (product) => {
  const category = product.category?.slug || product.category || '';
  return {
    ...product,
    category,
    categoryName: product.category?.name || category,
    categoryId: product.category?._id || product.categoryId || '',
    type: product.type || typeFromCategory(category),
    design: product.design || 'logo',
    colors: (product.colors || []).map(colorValue),
    sizes: product.sizes || [],
    stock: Number(product.stock || 0),
    rating: product.ratingAvg ?? product.rating ?? 0,
    reviewsCount: product.ratingCount ?? product.reviewsCount ?? 0,
    variants: product.variants || [],
  };
};

export const normalizeProductList = (response) => {
  const products = response.products || response.items || [];
  return {
    items: products.map(normalizeProduct),
    total: response.total ?? products.length,
    pages: response.pages ?? 1,
    page: response.page ?? 1,
  };
};

// Stock par variante (taille × couleur).
// - Produit existant : on conserve le stock réel de chaque variante encore présente ; les nouvelles
//   combinaisons partent à 0 (à remplir dans la page Stock). Avant, toute modification du total ou
//   l'ajout d'une couleur redistribuait le stock à parts égales et écrasait les vraies quantités.
// - Nouveau produit : le total saisi est réparti entre les variantes.
const toStockMatrix = (data, sizes, colors) => {
  const previous = data.variants || [];
  if (previous.length) {
    const expected = new Set(sizes.flatMap((size) => colors.map((color) => `${size}|${color}`)));
    return previous
      .filter((variant) => expected.has(`${variant.size}|${variant.color}`))
      .map(({ size, color, stock }) => ({ size, color, stock: Number(stock) || 0 }));
  }
  const count = sizes.length * colors.length;
  const total = Math.max(0, Math.floor(Number(data.stock) || 0));
  if (!count) return [];
  const base = Math.floor(total / count);
  const remainder = total % count;
  return sizes.flatMap((size, sizeIndex) => colors.map((color, colorIndex) => {
    const index = sizeIndex * colors.length + colorIndex;
    return { size, color, stock: base + (index < remainder ? 1 : 0) };
  }));
};

const toApiProduct = (data) => {
  const sizes = data.sizes || [];
  const colors = (data.colors || []).map((color) => typeof color === 'string' ? color : color.name);
  return {
    name: data.name,
    description: data.description || '',
    price: Number(data.price),
    category: data.categoryId || data.category,
    design: data.design || 'logo',
    sizes,
    colors,
    ...(data.images !== undefined ? { images: data.images } : {}),
    stockMatrix: data.stockMatrix || toStockMatrix(data, sizes, colors),
  };
};

const mock = {
  async list({ category, size, color, maxPrice, sort, search, page = 1, limit = 9 } = {}) {
    await wait();
    let items = [...read().products];
    if (category && category !== 'all') items = items.filter((p) => p.category === category);
    if (size) items = items.filter((p) => p.sizes.includes(size));
    if (color) items = items.filter((p) => p.colors.some((c) => c.name === color));
    if (maxPrice && Number(maxPrice) < 200) items = items.filter((p) => p.price <= Number(maxPrice));
    if (search) items = items.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
    if (sort === 'price-asc') items.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') items.sort((a, b) => b.price - a.price);
    else if (sort === 'rating') items.sort((a, b) => b.rating - a.rating);
    else items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const total = items.length;
    const start = (page - 1) * limit;
    return { items: items.slice(start, start + limit), total, pages: Math.max(1, Math.ceil(total / limit)), page };
  },
  async get(id) {
    await wait();
    const p = read().products.find((x) => x._id === id);
    if (!p) throw new ApiError('Produit introuvable.', 404);
    return p;
  },
  async create(data) {
    await wait();
    const db = read();
    const p = { ...data, _id: newId(), rating: 0, reviewsCount: 0, createdAt: new Date().toISOString() };
    db.products.unshift(p);
    write(db);
    return p;
  },
  async update(id, data) {
    await wait();
    const db = read();
    const i = db.products.findIndex((x) => x._id === id);
    if (i < 0) throw new ApiError('Produit introuvable.', 404);
    db.products[i] = { ...db.products[i], ...data };
    write(db);
    return db.products[i];
  },
  async remove(id) {
    await wait();
    const db = read();
    db.products = db.products.filter((x) => x._id !== id);
    write(db);
    return { message: 'Produit supprimé.' };
  },
};

const real = {
  list: (params = {}) => {
    const { search, color, ...rest } = params;
    const query = { ...rest, ...(search ? { q: search } : {}), ...(color ? { color } : {}) };
    if (Number(query.maxPrice) >= 200) delete query.maxPrice;
    if (query.category === 'all') delete query.category;
    else if (CATEGORY_ALIASES[query.category]) query.category = CATEGORY_ALIASES[query.category];
    if (query.sort === 'new') query.sort = 'newest';
    return api.get('/products', { params: query }).then((r) => normalizeProductList(r.data));
  },
  get: (id) => api.get(`/products/${id}`).then((r) => normalizeProduct(r.data.product)),
  create: (data) => adminApi.post('/products', toApiProduct(data)).then((r) => normalizeProduct(r.data.product)),
  update: (id, data) => adminApi.put(`/products/${id}`, toApiProduct(data)).then((r) => normalizeProduct(r.data.product)),
  remove: (id) => adminApi.delete(`/products/${id}`).then((r) => r.data),
};

export default USE_MOCK ? mock : real;
