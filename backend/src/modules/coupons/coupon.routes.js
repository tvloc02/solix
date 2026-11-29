const express = require('express');
const router = express.Router();
const couponController = require('./coupon.controller');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');

router.post('/check', couponController.validateCoupon);
router.get('/', authenticate, authorize('admin', 'manager'), couponController.list);
router.post('/', authenticate, authorize('admin', 'manager'), couponController.create);
router.put('/:id', authenticate, authorize('admin', 'manager'), couponController.update);
router.delete('/:id', authenticate, authorize('admin', 'manager'), couponController.delete);

module.exports = router;
