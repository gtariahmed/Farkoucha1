import { adminApi, ADMIN_TOKEN_KEY, USE_MOCK } from './api';
import { read, ApiError } from './mockDb';

const withoutPassword = ({ password, ...user }) => user;
const currentMockAdmin = () => {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  return read().users.find((user) => user._id === token && user.role === 'admin') || null;
};

const mock = {
  async login({ email, password }) {
    const user = read().users.find((entry) => entry.email.toLowerCase() === email.toLowerCase());
    if (!user || user.role !== 'admin' || user.password !== password) {
      throw new ApiError('Email ou mot de passe incorrect.', 401);
    }
    return { token: user._id, user: withoutPassword(user) };
  },
  async me() {
    const user = currentMockAdmin();
    if (!user) throw new ApiError('Session administrateur invalide.', 401);
    return withoutPassword(user);
  },
  async logout() {
    return { message: 'Session administrateur fermée.' };
  },
};

const real = {
  login: (credentials) => adminApi.post('/admin/auth/login', credentials).then((response) => response.data),
  me: () => adminApi.get('/admin/auth/me').then((response) => response.data.user),
  logout: () => adminApi.post('/admin/auth/logout').then((response) => response.data),
};

export default USE_MOCK ? mock : real;
