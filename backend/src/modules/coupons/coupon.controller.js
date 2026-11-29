const couponService = require('./coupon.service');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = {
  list: async (req, res) => {
    try {
      const data = await couponService.list();
      return successResponse(res, data, 'Danh sách mã giảm giá');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  validateCoupon: async (req, res) => {
    try {
      const { code, amount } = req.body;
      const data = await couponService.checkCoupon(code, amount || 0);
      return successResponse(res, data, 'Áp dụng mã giảm giá thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  create: async (req, res) => {
    try {
      const data = await couponService.create(req.body);
      return successResponse(res, data, 'Tạo mã giảm giá thành công', 201);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  update: async (req, res) => {
    try {
      const data = await couponService.update(req.params.id, req.body);
      return successResponse(res, data, 'Cập nhật mã giảm giá thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  delete: async (req, res) => {
    try {
      await couponService.delete(req.params.id);
      return successResponse(res, null, 'Xóa mã giảm giá thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
