// Outils communs aux tests : connexion à une base DE TEST, requêtes HTTP et sessions.
// ⚠️ Les tests VIDENT la base : ils refusent de tourner si son nom ne finit pas par "_test".
const mongoose = require('mongoose');
const http = require('http');

process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test_access_secret_test_access_secret';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test_refresh_secret_test_refresh_secret';
process.env.JWT_ADMIN_ACCESS_SECRET = process.env.JWT_ADMIN_ACCESS_SECRET || 'test_admin_access_secret_test_admin_access_secret';
process.env.JWT_ADMIN_REFRESH_SECRET = process.env.JWT_ADMIN_REFRESH_SECRET || 'test_admin_refresh_secret_test_admin_refresh_secret';
process.env.NODE_ENV = 'test';

const TEST_URI = process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/farkoucha_test';

let server, base;

const start = async () => {
  await mongoose.connect(TEST_URI, { serverSelectionTimeoutMS: 5000 });
  if (!mongoose.connection.name.endsWith('_test')) throw new Error('Sécurité : la base de test doit se terminer par _test');
  const app = require('../app');
  server = http.createServer(app);
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
};

const stop = async () => {
  await new Promise((r) => server.close(r));
  await mongoose.disconnect();
};

const wipe = async () => {
  for (const m of Object.values(mongoose.connection.models)) await m.deleteMany({});
};

// api(method, path, { body, token, cookie }) -> { status, body, cookie }
const api = async (method, path, { body, token, cookie, form } = {}) => {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(base + path, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  const setCookie = res.headers.getSetCookie ? res.headers.getSetCookie()[0] : null;
  let json = null;
  try { json = await res.json(); } catch { /* pas de JSON */ }
  return { status: res.status, body: json, cookie: setCookie ? setCookie.split(';')[0] : null };
};

const userData = (n = 1) => ({
  firstName: 'Ahmed', lastName: `Test${n}`, email: `user${n}@test.com`, phone: '+21625311384',
  password: 'Motdepasse1', confirmPassword: 'Motdepasse1',
});

const registerUser = async (n = 1) => {
  const r = await api('POST', '/api/auth/register', { body: userData(n) });
  return { token: r.body.token, user: r.body.user, cookie: r.cookie, res: r };
};

// Crée un admin directement en base (la route publique ne le permet pas, c'est voulu).
const makeAdmin = async () => {
  const User = require('../models/User');
  await User.create({ firstName: 'Admin', lastName: 'Test', email: 'admin@test.com', phone: '+21600000000', password: 'Motdepasse1', role: 'admin' });
  const r = await api('POST', '/api/admin/auth/login', { body: { email: 'admin@test.com', password: 'Motdepasse1' } });
  return r.body.token;
};

module.exports = { start, stop, wipe, api, registerUser, makeAdmin, userData };
