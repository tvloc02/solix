const roleService = require('./role.service');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = {
  listRoles: async (req, res) => {
    try {
      const roles = await roleService.getRoles();
      return successResponse(res, roles, 'Danh sách vai trò');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  listPermissions: async (req, res) => {
    try {
      const perms = await roleService.getPermissions();
      return successResponse(res, perms, 'Danh sách quyền hạn');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  updateRole: async (req, res) => {
    try {
      const updated = await roleService.updateRolePermissions(req.params.id, req.body.permissions);
      return successResponse(res, updated, 'Cập nhật quyền hạn thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
