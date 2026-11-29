const paymentService = require('./payment.service');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = {
  createPayment: async (req, res) => {
    try {
      const payment = await paymentService.processPayment(req.body);
      return successResponse(res, payment, 'Ghi nhận thông tin thanh toán thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
