const express = require('express');
const router = express.Router();
const paymentController = require('./payment.controller');
const authenticate = require('../../middleware/authenticate');

router.post('/process', authenticate, paymentController.createPayment);

module.exports = router;
