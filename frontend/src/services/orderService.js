import api, { USE_MOCK, TOKEN_KEY } from './api';
import { read, write, wait, newId, ApiError } from './mockDb';

// Un libellé distinct par statut : « en attente » et « confirmée » ne sont plus confondus,
// ce qui permet au client de savoir s'il peut encore annuler.
export const STATUS_LABELS = {
  en_attente: 'En attente',
  confirmee: 'Confirmée',
  expediee: 'Expédiée',
  livree: 'Livrée',
  annulee: 'Annulée',
};

// Anciens libellés de la démo locale → codes de l'API
const LEGACY_CODES = {
  'En cours': 'confirmee',
  'En attente': 'en_attente',
  Confirmée: 'confirmee',
  Expédié: 'expediee',
  Expédiée: 'expediee',
  Livré: 'livree',
  Livrée: 'livree',
  Annulé: 'annulee',
  Annulée: 'annulee',
};

const normalizeOrder = (order) => {
  const statusCode = STATUS_LABELS[order.status] ? order.status : LEGACY_CODES[order.status] || order.status;
  return {
    ...order,
    statusCode,
    status: STATUS_LABELS[statusCode] || order.status,
    items: (order.items || []).map((item) => ({
      ...item,
      product: item.product || item.productId,
      qty: item.qty ?? item.quantity,
      type: item.type || 'tshirt',
      design: item.design || 'logo',
    })),
    address: order.shippingAddress
      ? {
        ...order.shippingAddress,
        address: order.shippingAddress.street,
        zip: order.shippingAddress.postalCode,
      }
      : order.address,
  };
};

// Le panier serveur fait foi : on n'envoie pas les articles du navigateur (le serveur relit le panier,
// ses prix et son code promo, puis le vide). Seuls l'adresse et le mode de paiement sont transmis.
const toApiOrder = (order) => ({
  shippingAddress: {
    fullName: order.address.fullName,
    phone: order.address.phone,
    street: order.address.street || order.address.address,
    city: order.address.city,
    governorate: order.address.governorate || order.address.city,
    postalCode: order.address.postalCode || order.address.zip,
    country: 'Tunisie',
  },
  paymentMethod: order.paymentMethod,
  ...(order.note ? { note: order.note } : {}),
});

const mock = {
  async create(payload) {
    await wait(400);
    const db = read();
    const user = localStorage.getItem(TOKEN_KEY);
    const n = db.orders.length + 1;
    const order = {
      ...payload,
      _id: newId(),
      number: `FK${10000 + n + Math.floor(Math.random() * 90)}`,
      user: user || null,
      status: 'en_attente',
      createdAt: new Date().toISOString(),
    };
    // décrémente le stock
    order.items.forEach((it) => {
      const p = db.products.find((x) => x._id === it.product);
      if (p) p.stock = Math.max(0, p.stock - it.qty);
    });
    db.orders.unshift(order);
    write(db);
    return normalizeOrder(order);
  },
  async mine() {
    await wait();
    const uid = localStorage.getItem(TOKEN_KEY);
    return read().orders.filter((o) => o.user === uid).map(normalizeOrder);
  },
  async get(id) {
    await wait();
    const o = read().orders.find((x) => x._id === id);
    if (!o) throw new ApiError('Commande introuvable.', 404);
    return normalizeOrder(o);
  },
  async cancel(id) {
    await wait();
    const db = read();
    const o = db.orders.find((x) => x._id === id);
    if (!o) throw new ApiError('Commande introuvable.', 404);
    if (normalizeOrder(o).statusCode !== 'en_attente') throw new ApiError('Cette commande ne peut plus être annulée.', 400);
    o.status = 'annulee';
    write(db);
    return normalizeOrder(o);
  },
};

// Les routes /admin/orders passent par adminService (jeton administrateur), pas par ce service client.
const real = {
  create: (data) => api.post('/orders', toApiOrder(data)).then((r) => normalizeOrder(r.data.order)),
  mine: () => api.get('/orders').then((r) => (r.data.orders || []).map(normalizeOrder)),
  get: (id) => api.get(`/orders/${id}`).then((r) => normalizeOrder(r.data.order)),
  cancel: (id) => api.put(`/orders/${id}/cancel`).then((r) => normalizeOrder(r.data.order)),
};

export default USE_MOCK ? mock : real;
