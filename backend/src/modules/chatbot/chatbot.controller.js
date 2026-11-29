const chatbotService = require('./chatbot.service');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = {
  chat: async (req, res) => {
    try {
      const userId = req.user ? req.user._id : null;
      const result = await chatbotService.sendMessage({
        ...req.body,
        userId
      });
      return successResponse(res, result, 'Tin nhắn đã được gửi');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },

  getHistory: async (req, res) => {
    try {
      const data = await chatbotService.getHistory(req.params.conversationId);
      return successResponse(res, data, 'Lịch sử cuộc trò chuyện');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },

  listConversations: async (req, res) => {
    try {
      const data = await chatbotService.listConversations();
      return successResponse(res, data, 'Danh sách hội thoại hỗ trợ');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
