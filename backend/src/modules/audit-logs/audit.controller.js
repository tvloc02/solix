const auditService = require('./audit.service');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = {
  listLogs: async (req, res) => {
    try {
      const data = await auditService.getLogs(req.query);
      return successResponse(res, data, 'Nhật ký hoạt động hệ thống');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },

  createLog: async (req, res) => {
    try {
      const log = await auditService.createLog({
        ...req.body,
        user: req.user?._id,
        userName: req.user?.name || req.body.userName || 'System',
        userRole: req.user?.role || req.body.userRole || 'admin',
        ipAddress: req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '127.0.0.1'
      });
      return successResponse(res, log, 'Ghi nhận nhật ký thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};

