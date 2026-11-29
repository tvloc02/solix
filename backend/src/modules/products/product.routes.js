const express = require('express');
const router = express.Router();
const productController = require('./product.controller');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');

router.get('/', productController.getAll);
router.get('/slug/:slug', productController.getBySlug);
router.get('/:id', productController.getById);

router.post('/', authenticate, authorize('admin', 'manager'), productController.create);
router.put('/:id', authenticate, authorize('admin', 'manager'), productController.update);
router.delete('/:id', authenticate, authorize('admin', 'manager'), productController.delete);

module.exports = router;
