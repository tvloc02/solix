const express = require('express');
const router = express.Router();
const cartController = require('./cart.controller');
const authenticate = require('../../middleware/authenticate');

router.use(authenticate);
router.get('/', cartController.getCart);
router.post('/add', cartController.addToCart);
router.put('/update', cartController.updateQuantity);
router.delete('/item/:itemId', cartController.removeItem);
router.delete('/clear', cartController.clearCart);

module.exports = router;
