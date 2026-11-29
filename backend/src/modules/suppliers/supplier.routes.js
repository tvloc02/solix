const express = require('express');
const router = express.Router();
const supplierController = require('./supplier.controller');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');

router.use(authenticate, authorize('admin', 'manager'));
router.get('/', supplierController.list);
router.post('/', supplierController.create);
router.put('/:id', supplierController.update);
router.delete('/:id', supplierController.delete);

module.exports = router;
