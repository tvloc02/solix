const express = require('express');
const router = express.Router();
const orderController = require('./order.controller');
const { validateCheckout } = require('./order.validation');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');

// Public tracking
router.get('/track/:code', orderController.trackByCode);

// Customer or guest checkout
router.post('/checkout', (req, res, next) => {
  // Allow optional auth
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authenticate(req, res, next);
  }
  next();
}, validate(validateCheckout), orderController.create);

// Authenticated routes
router.use(authenticate);
router.get('/', orderController.list);
router.get('/:id', orderController.getById);
router.patch('/:id/status', authorize('admin', 'manager', 'staff'), orderController.updateStatus);
router.patch('/:id/assign', authorize('admin', 'manager'), orderController.assignStaff);

module.exports = router;
