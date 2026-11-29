const reviewService = require('./review.service');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = {
  getByProduct: async (req, res) => {
    try {
      const data = await reviewService.getByProduct(req.params.productId);
      return successResponse(res, data, 'Đánh giá sản phẩm');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  create: async (req, res) => {
    try {
      const data = await reviewService.create(req.user._id, req.body);
      return successResponse(res, data, 'Gửi đánh giá thành công', 201);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
