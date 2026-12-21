const express = require('express');
const rateLimit = require('express-rate-limit');
const c = require('../controllers/adminAuthController');
const { protectAdmin } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { loginSchema } = require('../utils/schemas/authSchemas');

const router = express.Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'production' ? 20 : 200,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Trop de tentatives, réessayez dans 15 minutes.' },
});

router.post('/login', loginLimiter, validate(loginSchema), c.login);
router.post('/refresh', c.refresh);
router.post('/logout', c.logout);
router.get('/me', protectAdmin, c.me);

module.exports = router;
