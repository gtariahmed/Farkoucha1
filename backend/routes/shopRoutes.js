const express = require('express');
const cart = require('../controllers/cartController');
const orders = require('../controllers/orderController');
const reviews = require('../controllers/reviewController');
const favs = require('../controllers/favoriteController');
const coupons = require('../controllers/couponController');
const pub = require('../controllers/publicController');
const { protect } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const S = require('../utils/schemas/shopSchemas');
const { upload } = require('../services/upload');

// ----- Panier (connecté) -----
const cartR = express.Router();
cartR.use(protect);
cartR.get('/', cart.getCart);
cartR.post('/items', validate(S.cartItem), cart.addItem);
cartR.put('/items/:itemId', validate(S.cartQtySchema), cart.updateItem);
cartR.delete('/items/:itemId', cart.removeItem);
cartR.delete('/', cart.clearCart);
cartR.post('/merge', validate(S.cartMergeSchema), cart.mergeCart);
cartR.post('/coupon', validate(S.couponCodeSchema), cart.applyCoupon);
cartR.delete('/coupon', cart.removeCoupon);

// ----- Commandes -----
const ordersR = express.Router();
ordersR.use(protect);
ordersR.post('/', validate(S.orderSchema), orders.create);
ordersR.get('/', orders.myOrders);
ordersR.get('/:id', orders.getOrder);
ordersR.put('/:id/cancel', orders.cancelMine);

// ----- Avis -----
const reviewsR = express.Router();
reviewsR.get('/', reviews.listAll);
reviewsR.get('/product/:productId', reviews.forProduct);
reviewsR.post('/product/:productId', protect, validate(S.reviewSchema), reviews.create);
reviewsR.delete('/:id', protect, reviews.remove);

// ----- Favoris -----
const favsR = express.Router();
favsR.use(protect);
favsR.get('/', favs.list);
favsR.get('/ids', favs.ids);
favsR.post('/:productId', favs.add);
favsR.delete('/:productId', favs.remove);

// ----- Codes promo -----
const couponsR = express.Router();
couponsR.post('/validate', validate(S.couponCodeSchema.extend({ subtotal: require('zod').z.number().min(0).optional() })), coupons.validateCode);

// ----- Public -----
const publicR = express.Router();
publicR.post('/contact', validate(S.contactSchema), pub.contact);
publicR.get('/meta', pub.meta);
publicR.post('/uploads/review', protect, upload.array('images', 4), async (req, res) => {
  const { saveImage } = require('../services/upload');
  const AppError = require('../utils/AppError');
  if (!req.files || !req.files.length) throw new AppError('Aucune image reçue.', 400);
  const out = [];
  for (const f of req.files) out.push((await saveImage(f, 'farkoucha/reviews')).url); // eslint-disable-line no-await-in-loop
  res.status(201).json({ success: true, urls: out });
});

module.exports = { cartR, ordersR, reviewsR, favsR, couponsR, publicR };
