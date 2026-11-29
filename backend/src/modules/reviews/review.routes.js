const express = require('express');
const router = express.Router();
const reviewController = require('./review.controller');
const authenticate = require('../../middleware/authenticate');

router.get('/product/:productId', reviewController.getByProduct);
router.post('/', authenticate, reviewController.create);

module.exports = router;
