const express = require('express');
const router = express.Router();
const roleController = require('./role.controller');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');

router.use(authenticate, authorize('admin'));
router.get('/', roleController.listRoles);
router.get('/permissions', roleController.listPermissions);
router.put('/:id', roleController.updateRole);

module.exports = router;
