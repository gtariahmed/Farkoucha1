import { adminApi, USE_MOCK } from './api';
import { read, write, wait, newId, ApiError, COLORS } from './mockDb';
import { normalizeProductList } from './productService';

const colorValue = (color) => {
  if (typeof color !== 'string') return color;
  return COLORS.find((entry) => entry.name.toLowerCase() === color.toLowerCase()) || { name: color, hex: '#444444' };
};

const normalizeSettings = (settings) => ({
  ...settings,
  shippingFee: settings.shippingFee ?? settings.shipping ?? 10,
  freeShippingThreshold: settings.freeShippingThreshold ?? 200,
  contactEmail: settings.contactEmail ?? settings.email ?? '',
  contactPhone: settings.contactPhone ?? settings.phone ?? '',
  sizes: settings.sizes || [],
  colors: (settings.colors || []).map(colorValue),
});

const normalizeAdminOrder = (order) => {
  const statusLabels = {
    en_attente: 'En attente',
    confirmee: 'Confirmée',
    expediee: 'Expédiée',
    livree: 'Livrée',
    annulee: 'Annulée',
    'En cours': 'En cours',
    Expédié: 'Expédié',
    Livré: 'Livré',
    Annulé: 'Annulé',
  };
  const statusCodes = {
    'En attente': 'en_attente',
    'En cours': 'confirmee',
    Confirmée: 'confirmee',
    Expédiée: 'expediee',
    Expédié: 'expediee',
    Livrée: 'livree',
    Livré: 'livree',
    Annulée: 'annulee',
    Annulé: 'annulee',
  };
  return {
    ...order,
    statusCode: statusCodes[order.status] || order.status,
    status: statusLabels[order.status] || order.status,
    address: order.shippingAddress || order.address,
    customerName: order.shippingAddress?.fullName
      || (order.user ? `${order.user.firstName || ''} ${order.user.lastName || ''}`.trim() : '')
      || order.address?.fullName
      || '—',
  };
};

const mock = {
  async stats() {
    await wait();
    const db = read();
    const valid = db.orders.filter((o) => o.status !== 'Annulé');
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(Date.now() - (6 - i) * 864e5);
      return { key: d.toISOString().slice(0, 10), label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`, total: 0 };
    });
    valid.forEach((o) => {
      const d = days.find((x) => x.key === new Date(o.createdAt).toISOString().slice(0, 10));
      if (d) d.total += o.total;
    });
    return {
      totalSales: valid.reduce((s, o) => s + o.total, 0),
      orders: db.orders.length,
      customers: db.users.filter((u) => u.role === 'user').length,
      last7Days: days,
      recentProducts: db.products.slice(0, 4),
    };
  },
  async products() {
    await wait();
    return normalizeProductList({ products: read().products, total: read().products.length });
  },
  async customers() {
    await wait();
    const db = read();
    return db.users.map(({ password, ...u }) => ({
      ...u,
      isActive: u.isActive !== false,
      role: u.role === 'user' ? 'client' : u.role,
      ordersCount: db.orders.filter((o) => o.user === u._id).length,
      spent: db.orders.filter((o) => o.user === u._id).reduce((s, o) => s + o.total, 0),
    }));
  },
  async toggleCustomer(id) {
    await wait();
    const db = read();
    const user = db.users.find((item) => item._id === id);
    if (!user) throw new ApiError('Utilisateur introuvable.', 404);
    if (user.role === 'admin') throw new ApiError('Impossible de modifier un compte administrateur.', 403);
    user.isActive = user.isActive === false;
    write(db);
    return { _id: user._id, isActive: user.isActive };
  },
  async updateCustomer(id, profile) {
    await wait();
    const db = read();
    const user = db.users.find((item) => item._id === id);
    if (!user) throw new ApiError('Utilisateur introuvable.', 404);
    if (user.role === 'admin') throw new ApiError('Impossible de modifier un compte administrateur.', 403);
    if (db.users.some((item) => item._id !== id && item.email.toLowerCase() === profile.email.toLowerCase())) {
      throw new ApiError('Cette adresse e-mail est déjà utilisée.', 409);
    }
    Object.assign(user, profile, { name: `${profile.firstName} ${profile.lastName}`.trim() });
    write(db);
    return { ...user, role: 'client', isActive: user.isActive !== false };
  },
  async deleteCustomer(id) {
    await wait();
    const db = read();
    const user = db.users.find((item) => item._id === id);
    if (!user) throw new ApiError('Utilisateur introuvable.', 404);
    if (user.role === 'admin') throw new ApiError('Impossible de supprimer un compte administrateur.', 403);
    db.users = db.users.filter((item) => item._id !== id);
    write(db);
  },
  async orders() {
    await wait();
    return read().orders.map(normalizeAdminOrder);
  },
  async updateOrderStatus(id, status) {
    await wait();
    const db = read();
    const order = db.orders.find((item) => item._id === id);
    if (!order) throw new ApiError('Commande introuvable.', 404);
    const labels = { en_attente: 'En attente', confirmee: 'Confirmée', expediee: 'Expédié', livree: 'Livré', annulee: 'Annulé' };
    order.status = labels[status] || status;
    write(db);
    return normalizeAdminOrder(order);
  },
  async getMeta() {
    await wait(80);
    const db = read();
    return {
      categories: db.categories,
      sizes: db.sizes,
      colors: db.colors.map(colorValue),
      settings: normalizeSettings(db.settings),
    };
  },
  async saveMeta(patch) {
    await wait();
    const db = read();
    if (patch.categories) db.categories = patch.categories;
    if (patch.sizes) db.sizes = patch.sizes;
    if (patch.colors) db.colors = patch.colors.map((color) => colorValue(color));
    if (patch.settings) {
      const { shippingFee, freeShippingThreshold, contactEmail, contactPhone } = patch.settings;
      db.settings = {
        ...db.settings,
        ...(shippingFee !== undefined ? { shipping: shippingFee } : {}),
        ...(freeShippingThreshold !== undefined ? { freeShippingThreshold } : {}),
        ...(contactEmail !== undefined ? { email: contactEmail } : {}),
        ...(contactPhone !== undefined ? { phone: contactPhone } : {}),
      };
    }
    write(db);
    return {
      categories: db.categories,
      sizes: db.sizes,
      colors: db.colors.map(colorValue),
      settings: normalizeSettings(db.settings),
    };
  },
  async createCategory(data) {
    await wait();
    const db = read();
    const category = { ...data, _id: newId(), slug: data.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '') };
    db.categories.push(category);
    write(db);
    return category;
  },
  async deleteCategory(id) {
    await wait();
    const db = read();
    db.categories = db.categories.filter((category) => category._id !== id);
    write(db);
  },
  async uploadImages(files) {
    return Promise.all(files.map((file) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ url: String(reader.result), publicId: `mock:${file.name}` });
      reader.onerror = () => reject(reader.error || new Error('Lecture de l’image impossible.'));
      reader.readAsDataURL(file);
    })));
  },
  async messages() {
    await wait();
    return read().messages;
  },
};

const real = {
  stats: () => adminApi.get('/admin/stats').then((r) => r.data),
  products: () => adminApi.get('/admin/products').then((r) => normalizeProductList(r.data)),
  customers: () => adminApi.get('/admin/users').then((r) => (r.data.users || []).map((user) => ({
    ...user,
    name: user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim(),
    spent: user.totalSpent ?? 0,
  }))),
  toggleCustomer: (id) => adminApi.put(`/admin/users/${id}/toggle`).then((r) => r.data.user),
  updateCustomer: (id, profile) => adminApi.put(`/admin/users/${id}`, profile).then((r) => r.data.user),
  deleteCustomer: (id) => adminApi.delete(`/admin/users/${id}`).then((r) => r.data),
  orders: () => adminApi.get('/admin/orders').then((r) => (r.data.orders || []).map(normalizeAdminOrder)),
  updateOrderStatus: (id, status) => adminApi.put(`/admin/orders/${id}/status`, { status }).then((r) => normalizeAdminOrder(r.data.order)),
  getMeta: async () => {
    const [categoriesResponse, settingsResponse] = await Promise.all([
      adminApi.get('/categories', { params: { all: true } }),
      adminApi.get('/admin/settings'),
    ]);
    const settings = normalizeSettings(settingsResponse.data.settings || {});
    return {
      categories: categoriesResponse.data.categories || [],
      sizes: settings.sizes,
      colors: settings.colors,
      settings,
    };
  },
  saveMeta: async (patch) => {
    const body = {};
    if (patch.sizes) body.sizes = patch.sizes;
    if (patch.colors) body.colors = patch.colors.map((color) => color.name);
    if (patch.settings) {
      const { shippingFee, freeShippingThreshold, contactEmail, contactPhone } = patch.settings;
      Object.assign(body, { shippingFee, freeShippingThreshold, contactEmail, contactPhone });
    }
    await adminApi.put('/admin/settings', body);
    return real.getMeta();
  },
  createCategory: (data) => adminApi.post('/categories', data).then((r) => r.data.category),
  deleteCategory: (id) => adminApi.delete(`/categories/${id}`).then((r) => r.data),
  uploadImages: async (files) => {
    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));
    const response = await adminApi.post('/admin/uploads', formData);
    return response.data.images;
  },
  messages: () => adminApi.get('/admin/messages').then((r) => r.data.messages || []),
};

export { newId, ApiError };
export default USE_MOCK ? mock : real;
