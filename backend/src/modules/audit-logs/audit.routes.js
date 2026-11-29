const express = require('express');
const router = express.Router();
const auditController = require('./audit.controller');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');

router.use(authenticate, authorize('admin'));
router.get('/', auditController.listLogs);
router.post('/', auditController.createLog);

module.exports = router;
