const categoryService = require('./category.service');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = {
  getAll: async (req, res) => {
    try {
      const data = await categoryService.list();
      return successResponse(res, data, 'Danh sách danh mục');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  create: async (req, res) => {
    try {
      const data = await categoryService.create(req.body);
      return successResponse(res, data, 'Tạo danh mục thành công', 201);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  update: async (req, res) => {
    try {
      const data = await categoryService.update(req.params.id, req.body);
      return successResponse(res, data, 'Cập nhật danh mục thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  delete: async (req, res) => {
    try {
      await categoryService.delete(req.params.id);
      return successResponse(res, null, 'Xóa danh mục thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
