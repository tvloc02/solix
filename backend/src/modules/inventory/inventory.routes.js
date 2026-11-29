const express = require('express');
const router = express.Router();
const inventoryController = require('./inventory.controller');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');

router.use(authenticate);
router.get('/', authorize('admin', 'manager', 'staff'), inventoryController.getList);
router.post('/:productId/update', authorize('admin', 'manager', 'staff'), inventoryController.updateStock);
router.get('/transactions', authorize('admin', 'manager', 'staff'), inventoryController.getTransactions);

module.exports = router;
