const express = require('express');
const c = require('../controllers/catalogController');
const { protectAdmin, optionalAuth } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { categorySchema, productSchema, productUpdateSchema } = require('../utils/schemas/catalogSchemas');

const categories = express.Router();
categories.get('/', optionalAuth, c.listCategories);
categories.post('/', protectAdmin, validate(categorySchema), c.createCategory);
categories.put('/:id', protectAdmin, validate(categorySchema.partial()), c.updateCategory);
categories.delete('/:id', protectAdmin, c.deleteCategory);

const products = express.Router();
products.get('/', c.listProducts);
products.get('/:id', optionalAuth, c.getProduct);
products.post('/', protectAdmin, validate(productSchema), c.createProduct);
products.put('/:id', protectAdmin, validate(productUpdateSchema), c.updateProduct);
products.delete('/:id', protectAdmin, c.deleteProduct);

module.exports = { categories, products };
