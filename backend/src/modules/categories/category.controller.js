const categoryService = require('./category.service');
const { successResponse, errorResponse } = require('../../utils/response');
const { logAction } = require('../../middleware/auditLogger');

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
      if (req.user) {
        await logAction(req.user._id, 'CREATE', 'categories', `Tạo danh mục mới: ${data.name}`, req);
      }
      return successResponse(res, data, 'Tạo danh mục thành công', 201);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  update: async (req, res) => {
    try {
      const data = await categoryService.update(req.params.id, req.body);
      if (req.user) {
        const isConfig = req.body.layoutConfig ? ' & cấu hình giao diện trang' : '';
        await logAction(req.user._id, 'UPDATE', 'categories', `Cập nhật danh mục${isConfig}: ${data?.name || req.params.id}`, req);
      }
      return successResponse(res, data, 'Cập nhật danh mục thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  delete: async (req, res) => {
    try {
      await categoryService.delete(req.params.id);
      if (req.user) {
        await logAction(req.user._id, 'DELETE', 'categories', `Xóa danh mục: ${req.params.id}`, req);
      }
      return successResponse(res, null, 'Xóa danh mục thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
