const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const {
  ADMIN_REFRESH_COOKIE,
  signAdminAccessToken,
  signAdminRefreshToken,
  hashToken,
  adminRefreshCookieOptions,
  adminRefreshSecret,
} = require('../utils/tokens');

const clearCookie = (res) => res.clearCookie(ADMIN_REFRESH_COOKIE, {
  ...adminRefreshCookieOptions(),
  maxAge: undefined,
});

const startAdminSession = async (res, user) => {
  const accessToken = signAdminAccessToken(user);
  const refreshToken = signAdminRefreshToken(user);
  user.adminRefreshTokenHash = hashToken(refreshToken);
  await user.save();
  res.cookie(ADMIN_REFRESH_COOKIE, refreshToken, adminRefreshCookieOptions());
  res.json({ success: true, token: accessToken, user });
};

const login = async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  if (!user || user.role !== 'admin' || !(await user.comparePassword(req.body.password))) {
    throw new AppError('Email ou mot de passe incorrect.', 401);
  }
  if (!user.isActive) throw new AppError('Ce compte est désactivé.', 403);
  await startAdminSession(res, user);
};

const refresh = async (req, res) => {
  const token = req.cookies[ADMIN_REFRESH_COOKIE];
  if (!token) throw new AppError('Session administrateur absente, veuillez vous connecter.', 401);
  const payload = jwt.verify(token, adminRefreshSecret(), { audience: 'admin', issuer: 'farkoucha-api' });
  const user = await User.findById(payload.id).select('+adminRefreshTokenHash');
  if (!user || !user.isActive || user.role !== 'admin' || user.adminRefreshTokenHash !== hashToken(token)) {
    if (user) {
      user.adminRefreshTokenHash = undefined;
      await user.save();
    }
    clearCookie(res);
    throw new AppError('Session administrateur invalide, veuillez vous reconnecter.', 401);
  }
  await startAdminSession(res, user);
};

const logout = async (req, res) => {
  const token = req.cookies[ADMIN_REFRESH_COOKIE];
  if (token) {
    try {
      const payload = jwt.verify(token, adminRefreshSecret(), { audience: 'admin', issuer: 'farkoucha-api' });
      await User.findByIdAndUpdate(payload.id, { $unset: { adminRefreshTokenHash: 1 } });
    } catch { /* jeton déjà expiré ou invalide */ }
  }
  clearCookie(res);
  res.json({ success: true, message: 'Session administrateur fermée.' });
};

const me = async (req, res) => res.json({ success: true, user: req.user });

module.exports = { login, refresh, logout, me };
