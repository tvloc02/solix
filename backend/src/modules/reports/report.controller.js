const reportService = require('./report.service');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = {
  getOverview: async (req, res) => {
    try {
      const data = await reportService.getRevenueOverview();
      return successResponse(res, data, 'Thống kê doanh thu và chỉ số vận hành');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
