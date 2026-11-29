const userService = require('./user.service');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = {
  getUsers: async (req, res) => {
    try {
      const result = await userService.listUsers(req.query);
      return successResponse(res, result, 'Lấy danh sách người dùng thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },

  createUser: async (req, res) => {
    try {
      const result = await userService.createUser(req.body, req);
      return successResponse(res, result, 'Tạo người dùng mới thành công', 201);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },

  updateUser: async (req, res) => {
    try {
      const result = await userService.updateUser(req.params.id, req.body, req);
      return successResponse(res, result, 'Cập nhật thông tin thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },

  deleteUser: async (req, res) => {
    try {
      const result = await userService.deleteUser(req.params.id, req);
      return successResponse(res, result, 'Xóa người dùng thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
