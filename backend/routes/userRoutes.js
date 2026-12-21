const router = require('express').Router();
const c = require('../controllers/userController');
const { protect } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { profileSchema, passwordSchema, addressSchema } = require('../utils/schemas/userSchemas');

router.use(protect);
router.put('/me', validate(profileSchema), c.updateMe);
router.put('/me/password', validate(passwordSchema), c.changePassword);
router.get('/me/addresses', c.listAddresses);
router.post('/me/addresses', validate(addressSchema), c.createAddress);
router.put('/me/addresses/:id', validate(addressSchema.partial()), c.updateAddress);
router.delete('/me/addresses/:id', c.deleteAddress);

module.exports = router;
