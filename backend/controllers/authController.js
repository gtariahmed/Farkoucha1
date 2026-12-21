const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const Cart = require('../models/Cart');
const AppError = require('../utils/AppError');
const mail = require('../services/mail');
const {
  REFRESH_COOKIE, signAccessToken, signRefreshToken, hashToken, refreshCookieOptions,
} = require('../utils/tokens');

const clearCookie = (res) => res.clearCookie(REFRESH_COOKIE, { ...refreshCookieOptions(), maxAge: undefined });

// Crée une session : 2 tokens, empreinte du refresh token en base, cookie HttpOnly.
const startSession = async (res, user, status = 200) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();
  res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions());
  res.status(status).json({ success: true, token: accessToken, user });
};

// POST /api/auth/register  (le rôle est toujours "client")
const register = async (req, res) => {
  if (await User.findOne({ email: req.body.email })) throw new AppError('Cet email est déjà utilisé.', 409);
  const user = await User.create({ ...req.body, role: 'client' });
  await startSession(res, user, 201);
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || user.role !== 'client' || !(await user.comparePassword(password))) throw new AppError('Email ou mot de passe incorrect.', 401);
  if (!user.isActive) throw new AppError('Ce compte est désactivé.', 403);
  await startSession(res, user);
};

// POST /api/auth/refresh
const refresh = async (req, res) => {
  const token = req.cookies[REFRESH_COOKIE];
  if (!token) throw new AppError('Session absente, veuillez vous connecter.', 401);
  const payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET, { audience: 'client', issuer: 'farkoucha-api' });
  const user = await User.findById(payload.id).select('+refreshTokenHash');
  if (!user || !user.isActive || user.role !== 'client' || user.refreshTokenHash !== hashToken(token)) {
    if (user) { user.refreshTokenHash = undefined; await user.save(); }
    clearCookie(res);
    throw new AppError('Session invalide, veuillez vous reconnecter.', 401);
  }
  await startSession(res, user);
};

// POST /api/auth/logout
const logout = async (req, res) => {
  const token = req.cookies[REFRESH_COOKIE];
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET, { audience: 'client', issuer: 'farkoucha-api' });
      await User.findByIdAndUpdate(payload.id, { $unset: { refreshTokenHash: 1 } });
    } catch { /* déjà expiré */ }
  }
  clearCookie(res);
  res.json({ success: true, message: 'Déconnecté.' });
};

const me = async (req, res) => res.json({ success: true, user: req.user });

// POST /api/auth/forgot-password : même réponse que l'email existe ou non.
const forgotPassword = async (req, res) => {
  const generic = { success: true, message: 'Si ce compte existe, un e-mail de réinitialisation a été envoyé.' };
  const user = await User.findOne({ email: req.body.email });
  if (user && user.isActive) {
    const raw = crypto.randomBytes(32).toString('hex');
    user.resetTokenHash = hashToken(raw);
    user.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();
    const link = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reinitialiser-mot-de-passe?token=${raw}`;
    try {
      await mail.sendMail({ to: user.email, subject: 'FARKOUCHA — Réinitialisation du mot de passe', text: `Bonjour ${user.firstName},\n\nPour choisir un nouveau mot de passe (lien valable 30 minutes) :\n${link}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message.` });
    } catch (e) {
      console.error('Envoi e-mail impossible :', e.message);
    }
  }
  res.json(generic);
};

// POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  const { token, password } = req.body;
  const user = await User.findOne({ resetTokenHash: hashToken(token), resetTokenExpires: { $gt: new Date() } })
    .select('+resetTokenHash +resetTokenExpires +password +refreshTokenHash +adminRefreshTokenHash');
  if (!user) throw new AppError('Lien invalide ou expiré.', 400);
  user.password = password;
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  user.refreshTokenHash = undefined; // déconnecte les anciennes sessions
  user.adminRefreshTokenHash = undefined;
  await user.save();
  clearCookie(res);
  res.json({ success: true, message: 'Mot de passe modifié. Vous pouvez vous connecter.' });
};

module.exports = { register, login, refresh, logout, me, forgotPassword, resetPassword };
