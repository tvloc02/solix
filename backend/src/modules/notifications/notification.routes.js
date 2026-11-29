const express = require('express');
const router = express.Router();
const notificationController = require('./notification.controller');
const authenticate = require('../../middleware/authenticate');

router.use(authenticate);
router.get('/me', notificationController.getMyNotifications);
router.patch('/:id/read', notificationController.read);

module.exports = router;
