const express = require('express');
const router = express.Router();
const settingController = require('./setting.controller');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');

router.get('/', settingController.getSettings);
router.put('/', authenticate, authorize('admin'), settingController.updateSettings);

module.exports = router;
