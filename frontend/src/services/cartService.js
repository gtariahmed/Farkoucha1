import api from './api';

const normalizeCart = (cart) => (cart.items || []).map((item) => ({
  _id: item._id,
  productId: String(item.product?._id || item.product || ''),
  name: item.name || 'Produit indisponible',
  image: item.image || '',
  type: 'tshirt',
  design: 'logo',
  price: Number(item.price || 0),
  size: item.size,
  color: item.color,
  hex: '#444444',
  qty: Number(item.quantity || 1),
  available: Number(item.available || 0),
  problem: item.problem || null,
}));

const unwrapCart = (response) => normalizeCart(response.data.cart);

const cartService = {
  get: () => api.get('/cart').then(unwrapCart),
  merge: (items) => api.post('/cart/merge', { items }).then(unwrapCart),
  add: (item) => api.post('/cart/items', {
    productId: item.productId,
    size: item.size,
    color: item.color,
    quantity: item.qty,
  }).then(unwrapCart),
  update: (itemId, quantity) => api.put(`/cart/items/${itemId}`, { quantity }).then(unwrapCart),
  remove: (itemId) => api.delete(`/cart/items/${itemId}`).then(unwrapCart),
};

export default cartService;
