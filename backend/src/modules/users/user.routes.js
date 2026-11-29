const express = require('express');
const router = express.Router();
const userController = require('./user.controller');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');

router.use(authenticate);
router.get('/', authorize('admin', 'manager'), userController.getUsers);
router.post('/', authorize('admin', 'manager'), userController.createUser);
router.put('/:id', authorize('admin', 'manager'), userController.updateUser);
router.delete('/:id', authorize('admin'), userController.deleteUser);

module.exports = router;
