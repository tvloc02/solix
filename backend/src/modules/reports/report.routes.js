const express = require('express');
const router = express.Router();
const reportController = require('./report.controller');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');

router.use(authenticate, authorize('admin', 'manager'));
router.get('/overview', reportController.getOverview);

module.exports = router;
