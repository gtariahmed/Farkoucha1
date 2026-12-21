const router = require('express').Router();
const a = require('../controllers/adminController');
const coupons = require('../controllers/couponController');
const catalog = require('../controllers/catalogController');
const pub = require('../controllers/publicController');
const { protectAdmin } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { couponSchema, orderStatusSchema, settingsSchema } = require('../utils/schemas/shopSchemas');
const { adminProfileSchema } = require('../utils/schemas/userSchemas');
const { upload } = require('../services/upload');

// Toutes les routes /api/admin/* exigent un jeton d'administrateur dédié.
router.use(protectAdmin);

router.get('/stats', a.stats);
router.get('/products', catalog.adminListProducts);
router.post('/uploads', upload.array('images', 6), pub.uploadImages);

router.get('/orders', a.listOrders);
router.put('/orders/:id/status', validate(orderStatusSchema), a.updateOrderStatus);

router.get('/users', a.listUsers);
router.put('/users/:id/toggle', a.toggleUser);
router.put('/users/:id', validate(adminProfileSchema), a.updateUser);
router.delete('/users/:id', a.deleteUser);

router.get('/reviews', a.listReviews);
router.put('/reviews/:id/toggle', a.toggleReview);

router.get('/messages', a.listMessages);
router.put('/messages/:id/read', a.readMessage);
router.delete('/messages/:id', a.deleteMessage);

router.get('/coupons', coupons.list);
router.post('/coupons', validate(couponSchema), coupons.create);
router.put('/coupons/:id', validate(couponSchema.partial()), coupons.update);
router.delete('/coupons/:id', coupons.remove);

router.get('/settings', a.getSettings);
router.put('/settings', validate(settingsSchema), a.updateSettings);

module.exports = router;
