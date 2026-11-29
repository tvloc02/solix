const express = require('express');
const router = express.Router();
const purchaseController = require('./purchase.controller');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');

router.use(authenticate, authorize('admin', 'manager'));
router.get('/', purchaseController.list);
router.post('/', purchaseController.create);
router.patch('/:id/receive', purchaseController.receive);

module.exports = router;
