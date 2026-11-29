const notiService = require('./notification.service');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = {
  getMyNotifications: async (req, res) => {
    try {
      const data = await notiService.getUserNotifications(req.user);
      return successResponse(res, data, 'Thông báo của bạn');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  read: async (req, res) => {
    try {
      const data = await notiService.markAsRead(req.params.id);
      return successResponse(res, data, 'Đã đánh dấu đã đọc');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
