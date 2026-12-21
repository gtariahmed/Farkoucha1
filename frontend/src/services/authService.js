import api, { USE_MOCK, TOKEN_KEY } from './api';
import { read, write, wait, newId, ApiError } from './mockDb';

const strip = ({ password, ...u }) => u;
const normalizeUser = (user) => ({
  ...user,
  name: user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim(),
});
const normalizeAddress = (address) => ({
  ...address,
  address: address.street || address.address || '',
  zip: address.postalCode || address.zip || '',
});
const toApiAddress = (address) => ({
  label: address.label,
  fullName: address.fullName,
  phone: address.phone,
  street: address.street || address.address,
  city: address.city,
  postalCode: address.postalCode || address.zip,
});
const splitName = (name = '') => {
  const [firstName, ...lastParts] = name.trim().split(/\s+/);
  return { firstName, lastName: lastParts.join(' ') };
};
const normalizeAuthResponse = (response) => ({
  ...response,
  user: normalizeUser(response.user),
});
const currentMockUser = () => {
  const token = localStorage.getItem(TOKEN_KEY);
  return read().users.find((u) => u._id === token) || null;
};

const mock = {
  async login({ email, password }) {
    await wait();
    const user = read().users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user || user.role === 'admin' || user.password !== password) throw new ApiError('Email ou mot de passe incorrect.', 401);
    if (user.isActive === false) throw new ApiError('Ce compte est désactivé.', 403);
    return { token: user._id, user: strip(user) };
  },
  async register({ name, email, phone, password }) {
    await wait();
    const db = read();
    if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) throw new ApiError('Cet email est déjà utilisé.', 409);
    const user = { _id: newId(), name, email, password, role: 'user', phone, addresses: [] };
    db.users.push(user);
    write(db);
    return { token: user._id, user: strip(user) };
  },
  async me() {
    await wait(80);
    const u = currentMockUser();
    if (!u) throw new ApiError('Non authentifié.', 401);
    return strip(u);
  },
  async logout() {
    await wait();
  },
  async forgotPassword({ email }) {
    await wait();
    if (!read().users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      // On ne révèle pas si l'email existe : même réponse.
    }
    return { message: 'Si cet email existe, un lien de réinitialisation vient de vous être envoyé.' };
  },
  async resetPassword() {
    await wait();
    throw new ApiError('La réinitialisation n’est pas disponible en mode démo.', 400);
  },
  async updateProfile(data) {
    await wait();
    const db = read();
    const u = db.users.find((x) => x._id === localStorage.getItem(TOKEN_KEY));
    if (!u) throw new ApiError('Non authentifié.', 401);
    Object.assign(u, data);
    write(db);
    return strip(u);
  },
  async listAddresses() {
    await wait();
    return currentMockUser()?.addresses || [];
  },
  async addAddress(addr) {
    await wait();
    const db = read();
    const u = db.users.find((x) => x._id === localStorage.getItem(TOKEN_KEY));
    const address = { ...addr, _id: newId() };
    u.addresses.push(address);
    write(db);
    return address;
  },
  async removeAddress(addrId) {
    await wait();
    const db = read();
    const u = db.users.find((x) => x._id === localStorage.getItem(TOKEN_KEY));
    u.addresses = u.addresses.filter((a) => a._id !== addrId);
    write(db);
    return addrId;
  },
};

const real = {
  login: (d) => api.post('/auth/login', d).then((r) => normalizeAuthResponse(r.data)),
  register: (d) => api.post('/auth/register', {
    ...splitName(d.name),
    email: d.email,
    phone: d.phone,
    password: d.password,
    confirmPassword: d.confirmPassword || d.password,
  }).then((r) => normalizeAuthResponse(r.data)),
  me: () => api.get('/auth/me').then((r) => normalizeUser(r.data.user)),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  forgotPassword: (d) => api.post('/auth/forgot-password', d).then((r) => r.data),
  resetPassword: (d) => api.post('/auth/reset-password', d).then((r) => r.data),
  updateProfile: (d) => api.put('/users/me', {
    ...splitName(d.name),
    ...(d.phone ? { phone: d.phone } : {}),
  }).then((r) => normalizeUser(r.data.user)),
  listAddresses: () => api.get('/users/me/addresses').then((r) => (r.data.addresses || []).map(normalizeAddress)),
  addAddress: (d) => api.post('/users/me/addresses', toApiAddress(d)).then((r) => normalizeAddress(r.data.address)),
  removeAddress: (id) => api.delete(`/users/me/addresses/${id}`).then((r) => id),
};

export default USE_MOCK ? mock : real;
