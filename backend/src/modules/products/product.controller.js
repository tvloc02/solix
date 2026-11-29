const productService = require('./product.service');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = {
  getAll: async (req, res) => {
    try {
      const data = await productService.list(req.query);
      return successResponse(res, data, 'Lấy danh sách món ăn thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  getBySlug: async (req, res) => {
    try {
      const data = await productService.getBySlug(req.params.slug);
      return successResponse(res, data, 'Chi tiết món ăn');
    } catch (err) {
      return errorResponse(res, err.message, 404);
    }
  },
  getById: async (req, res) => {
    try {
      const data = await productService.getById(req.params.id);
      return successResponse(res, data, 'Chi tiết món ăn');
    } catch (err) {
      return errorResponse(res, err.message, 404);
    }
  },
  create: async (req, res) => {
    try {
      const data = await productService.create(req.body);
      return successResponse(res, data, 'Tạo món ăn mới thành công', 201);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  update: async (req, res) => {
    try {
      const data = await productService.update(req.params.id, req.body);
      return successResponse(res, data, 'Cập nhật món ăn thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  delete: async (req, res) => {
    try {
      await productService.delete(req.params.id);
      return successResponse(res, null, 'Xóa món ăn thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
