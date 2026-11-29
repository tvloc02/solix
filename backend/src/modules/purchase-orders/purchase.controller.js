const purchaseService = require('./purchase.service');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = {
  list: async (req, res) => {
    try {
      const data = await purchaseService.list();
      return successResponse(res, data, 'Danh sách phiếu nhập kho');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  create: async (req, res) => {
    try {
      const data = await purchaseService.create(req.body, req);
      return successResponse(res, data, 'Tạo phiếu nhập thành công', 201);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  receive: async (req, res) => {
    try {
      const data = await purchaseService.receiveOrder(req.params.id, req);
      return successResponse(res, data, 'Xác nhận nhập kho hàng thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
