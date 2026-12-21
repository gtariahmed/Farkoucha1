const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { adminAccessSecret } = require('../utils/tokens');

// protect : exige un access token valide ("Authorization: Bearer <token>").
// Si OK, l'utilisateur est disponible dans req.user.
const bearerToken = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
};

const protect = async (req, res, next) => {
  const token = bearerToken(req);
  if (!token) throw new AppError('Non authentifié : token manquant', 401);

  const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET, { audience: 'client', issuer: 'farkoucha-api' });
  const user = await User.findById(payload.id);
  if (!user || !user.isActive || user.role !== 'client') throw new AppError('Compte introuvable ou session invalide', 401);

  req.user = user;
  next();
};

const protectAdmin = async (req, res, next) => {
  const token = bearerToken(req);
  if (!token) throw new AppError('Non authentifié : token administrateur manquant', 401);

  const payload = jwt.verify(token, adminAccessSecret(), { audience: 'admin', issuer: 'farkoucha-api' });
  const user = await User.findById(payload.id);
  if (!user || !user.isActive || user.role !== 'admin') throw new AppError('Compte administrateur introuvable ou désactivé', 401);

  req.user = user;
  next();
};

// restrictTo('admin') : à placer APRÈS protect pour limiter une route à certains rôles.
const restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(new AppError('Accès refusé : droits insuffisants', 403));
  }
  next();
};

module.exports = { protect, protectAdmin, restrictTo };

// optionalAuth : identifie l'utilisateur s'il envoie un token valide, sinon continue en visiteur.
const optionalAuth = async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return next();
  const token = header.slice(7);
  const audience = jwt.decode(token)?.aud;
  const isAdminToken = audience === 'admin';
  if (!isAdminToken && audience !== 'client') return next();

  let payload;
  try {
    payload = jwt.verify(
      token,
      isAdminToken ? adminAccessSecret() : process.env.JWT_ACCESS_SECRET,
      { audience, issuer: 'farkoucha-api' }
    );
  } catch {
    return next();
  }
  const user = await User.findById(payload.id);
  if (user && user.isActive && user.role === (isAdminToken ? 'admin' : 'client')) req.user = user;
  next();
};

module.exports.optionalAuth = optionalAuth;

