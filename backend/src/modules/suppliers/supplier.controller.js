const supplierService = require('./supplier.service');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = {
  list: async (req, res) => {
    try {
      const data = await supplierService.list();
      return successResponse(res, data, 'Danh sách nhà cung cấp');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  create: async (req, res) => {
    try {
      const data = await supplierService.create(req.body);
      return successResponse(res, data, 'Thêm nhà cung cấp thành công', 201);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  update: async (req, res) => {
    try {
      const data = await supplierService.update(req.params.id, req.body);
      return successResponse(res, data, 'Cập nhật nhà cung cấp thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  delete: async (req, res) => {
    try {
      await supplierService.delete(req.params.id);
      return successResponse(res, null, 'Xóa nhà cung cấp thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
