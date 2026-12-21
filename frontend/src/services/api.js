import axios from 'axios';

export const USE_MOCK = String(import.meta.env.VITE_USE_MOCK).toLowerCase() === 'true';
export const TOKEN_KEY = 'fk_token';
export const ADMIN_TOKEN_KEY = 'fk_admin_token';

const createApi = () => axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  withCredentials: true,
});

const api = createApi();
const adminApi = createApi();

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

adminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Client : le jeton d'accès expire après 7 jours. Sur un 401, on le renouvelle une seule fois
// grâce au cookie HttpOnly de refresh, puis on rejoue la requête. Sans cela, le client était
// déconnecté en silence (panier, commande, compte) à l'expiration du jeton.
let clientRefreshRequest;
api.interceptors.response.use(undefined, async (error) => {
  const request = error.config;
  const isAuthRequest = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout']
    .some((path) => request?.url?.startsWith(path));
  if (error.response?.status !== 401 || !request || request._clientRetried || isAuthRequest
    || !localStorage.getItem(TOKEN_KEY)) {
    return Promise.reject(error);
  }
  request._clientRetried = true;
  try {
    if (!clientRefreshRequest) {
      clientRefreshRequest = api.post('/auth/refresh')
        .then((response) => {
          localStorage.setItem(TOKEN_KEY, response.data.token);
          return response.data.token;
        })
        .finally(() => { clientRefreshRequest = null; });
    }
    const token = await clientRefreshRequest;
    request.headers.Authorization = `Bearer ${token}`;
    return api(request);
  } catch (refreshError) {
    localStorage.removeItem(TOKEN_KEY);
    return Promise.reject(refreshError);
  }
});

let adminRefreshRequest;
adminApi.interceptors.response.use(undefined, async (error) => {
  const request = error.config;
  const isAdminAuthRequest = ['/admin/auth/login', '/admin/auth/refresh', '/admin/auth/logout']
    .some((path) => request?.url?.startsWith(path));
  if (error.response?.status !== 401 || !request || request._adminRetried || isAdminAuthRequest) {
    return Promise.reject(error);
  }
  request._adminRetried = true;
  try {
    if (!adminRefreshRequest) {
      adminRefreshRequest = adminApi.post('/admin/auth/refresh')
        .then((response) => {
          localStorage.setItem(ADMIN_TOKEN_KEY, response.data.token);
          return response.data.token;
        })
        .finally(() => { adminRefreshRequest = null; });
    }
    const token = await adminRefreshRequest;
    request.headers.Authorization = `Bearer ${token}`;
    return adminApi(request);
  } catch (refreshError) {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    return Promise.reject(refreshError);
  }
});

// Normalise les erreurs : error.message contient toujours un texte lisible.
const normalizeError = (err) => {
  err.message = err.response?.data?.message || (err.code === 'ERR_NETWORK' ? 'Serveur injoignable.' : err.message);
  return Promise.reject(err);
};
api.interceptors.response.use((res) => res, normalizeError);
adminApi.interceptors.response.use((res) => res, normalizeError);

export default api;
export { adminApi };
