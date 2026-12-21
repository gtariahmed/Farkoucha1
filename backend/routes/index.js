const router = require('express').Router();
const { categories, products } = require('./catalogRoutes');
const shop = require('./shopRoutes');

router.use('/auth', require('./authRoutes'));
router.use('/users', require('./userRoutes'));
router.use('/categories', categories);
router.use('/products', products);
router.use('/cart', shop.cartR);
router.use('/orders', shop.ordersR);
router.use('/reviews', shop.reviewsR);
router.use('/favorites', shop.favsR);
router.use('/coupons', shop.couponsR);
router.use('/admin/auth', require('./adminAuthRoutes'));
router.use('/admin', require('./adminRoutes'));
router.use('/', shop.publicR);

module.exports = router;
