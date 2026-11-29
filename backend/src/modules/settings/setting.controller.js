const settingService = require('./setting.service');
const { successResponse, errorResponse } = require('../../utils/response');
const { logAction } = require('../../middleware/auditLogger');

module.exports = {
  getSettings: async (req, res) => {
    try {
      const data = await settingService.getSettings();
      return successResponse(res, data, 'Cấu hình hệ thống');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  updateSettings: async (req, res) => {
    try {
      const data = await settingService.updateSettings(req.body);
      if (req.user) {
        await logAction(
          req.user._id,
          'UPDATE',
          'settings',
          `Cập nhật cấu hình hệ thống & màu sắc: ${req.body.storeName || 'Store Settings'}`,
          req
        );
      }
      return successResponse(res, data, 'Cập nhật cấu hình thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
