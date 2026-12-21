const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const REFRESH_COOKIE = 'refreshToken';
const ADMIN_REFRESH_COOKIE = 'adminRefreshToken';
const REFRESH_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 jours
const ADMIN_REFRESH_MAX_AGE = 2 * 60 * 60 * 1000; // 2 heures
const deriveSecret = (secret, scope) => process.env[scope]
  || crypto.createHmac('sha256', secret).update(`farkoucha:${scope}`).digest('hex');
const adminAccessSecret = () => deriveSecret(process.env.JWT_ACCESS_SECRET, 'JWT_ADMIN_ACCESS_SECRET');
const adminRefreshSecret = () => deriveSecret(process.env.JWT_REFRESH_SECRET, 'JWT_ADMIN_REFRESH_SECRET');

// Access token client : valable une semaine et envoyé dans l'en-tête Authorization.
const signAccessToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES || '7d',
    audience: 'client',
    issuer: 'farkoucha-api',
  });

// Refresh token client : valable une semaine, dans un cookie HttpOnly.
// jwtid = identifiant unique : deux tokens créés dans la même seconde restent différents.
const signRefreshToken = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d',
    jwtid: crypto.randomUUID(),
    audience: 'client',
    issuer: 'farkoucha-api',
  });

const signAdminAccessToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, adminAccessSecret(), {
    expiresIn: process.env.JWT_ADMIN_ACCESS_EXPIRES || '2h',
    audience: 'admin',
    issuer: 'farkoucha-api',
  });

const signAdminRefreshToken = (user) =>
  jwt.sign({ id: user._id }, adminRefreshSecret(), {
    expiresIn: process.env.JWT_ADMIN_REFRESH_EXPIRES || '2h',
    jwtid: crypto.randomUUID(),
    audience: 'admin',
    issuer: 'farkoucha-api',
  });

// On ne stocke jamais le refresh token lui-même en base, seulement son empreinte (SHA-256).
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const refreshCookieOptions = () => ({
  httpOnly: true, // le navigateur n'autorise pas JavaScript à lire ce cookie
  secure: process.env.NODE_ENV === 'production', // HTTPS uniquement en production
  sameSite: 'lax',
  path: '/api/auth', // le cookie n'est envoyé que vers les routes d'authentification
  maxAge: REFRESH_MAX_AGE,
});

const adminRefreshCookieOptions = () => ({
  ...refreshCookieOptions(),
  path: '/api/admin/auth',
  maxAge: ADMIN_REFRESH_MAX_AGE,
});

module.exports = {
  REFRESH_COOKIE,
  ADMIN_REFRESH_COOKIE,
  signAccessToken,
  signRefreshToken,
  signAdminAccessToken,
  signAdminRefreshToken,
  hashToken,
  refreshCookieOptions,
  adminRefreshCookieOptions,
  adminAccessSecret,
  adminRefreshSecret,
};
