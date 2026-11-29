const inventoryService = require('./inventory.service');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = {
  getList: async (req, res) => {
    try {
      const data = await inventoryService.getInventoryList();
      return successResponse(res, data, 'Danh sách tồn kho');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },

  updateStock: async (req, res) => {
    try {
      const data = await inventoryService.updateStock(req.params.productId, req.body, req);
      return successResponse(res, data, 'Cập nhật tồn kho thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },

  getTransactions: async (req, res) => {
    try {
      const data = await inventoryService.getTransactions(req.query.productId);
      return successResponse(res, data, 'Lịch sử xuất nhập tồn kho');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
