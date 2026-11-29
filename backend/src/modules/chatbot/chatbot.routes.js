const express = require('express');
const router = express.Router();
const chatbotController = require('./chatbot.controller');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');

router.post('/message', (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authenticate(req, res, next);
  }
  next();
}, chatbotController.chat);

router.get('/history/:conversationId', chatbotController.getHistory);
router.get('/conversations', authenticate, authorize('admin', 'manager', 'staff'), chatbotController.listConversations);

module.exports = router;
