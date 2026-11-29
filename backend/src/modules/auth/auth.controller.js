const authService = require('./auth.service');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = {
  register: async (req, res, next) => {
    try {
      const result = await authService.register(req.body, req);
      return successResponse(res, result, 'Đăng ký tài khoản thành công', 201);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },

  login: async (req, res, next) => {
    try {
      const result = await authService.login(req.body, req);
      return successResponse(res, result, 'Đăng nhập thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },

  getMe: async (req, res, next) => {
    try {
      const user = await authService.getProfile(req.user._id);
      return successResponse(res, user, 'Lấy thông tin tài khoản thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },

  updateMe: async (req, res, next) => {
    try {
      const user = await authService.updateProfile(req.user._id, req.body, req);
      return successResponse(res, user, 'Cập nhật tài khoản thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
