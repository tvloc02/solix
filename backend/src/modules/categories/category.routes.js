const express = require('express');
const router = express.Router();
const categoryController = require('./category.controller');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');

router.get('/', categoryController.getAll);
router.post('/', authenticate, authorize('admin', 'manager'), categoryController.create);
router.put('/:id', authenticate, authorize('admin', 'manager'), categoryController.update);
router.delete('/:id', authenticate, authorize('admin', 'manager'), categoryController.delete);

module.exports = router;
