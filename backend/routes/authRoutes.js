const express = require('express');
const rateLimit = require('express-rate-limit');
const c = require('../controllers/authController');
const { protect } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { registerSchema, loginSchema, forgotSchema, resetSchema } = require('../utils/schemas/authSchemas');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'production' ? 20 : 200,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Trop de tentatives, réessayez dans 15 minutes.' },
});

router.post('/register', authLimiter, validate(registerSchema), c.register);
router.post('/login', authLimiter, validate(loginSchema), c.login);
router.post('/forgot-password', authLimiter, validate(forgotSchema), c.forgotPassword);
router.post('/reset-password', authLimiter, validate(resetSchema), c.resetPassword);
router.post('/refresh', c.refresh);
router.post('/logout', c.logout);
router.get('/me', protect, c.me);

module.exports = router;
