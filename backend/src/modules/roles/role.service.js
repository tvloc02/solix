const Role = require('../../models/Role');
const Permission = require('../../models/Permission');

module.exports = {
  getRoles: async () => {
    return await Role.find().sort({ createdAt: 1 });
  },
  getPermissions: async () => {
    return await Permission.find().sort({ group: 1 });
  },
  updateRolePermissions: async (roleId, permissions) => {
    return await Role.findByIdAndUpdate(roleId, { permissions }, { new: true });
  }
};
