const Role = require('../models/Role');
const Permission = require('../models/Permission');
const { PERMISSIONS } = require('../utils/constants');

const seedRolesAndPermissions = async () => {
  console.log('[Seeder] Bắt đầu khởi tạo Roles & Permissions...');
  
  // Seed Permissions
  for (const p of PERMISSIONS) {
    await Permission.findOneAndUpdate({ code: p.code }, p, { upsert: true, new: true });
  }

  const allPerms = PERMISSIONS.map(p => p.code);
  const managerPerms = [
    'products.manage', 'categories.manage', 'orders.manage', 'inventory.manage',
    'coupons.manage', 'suppliers.manage', 'reports.view', 'support.chat'
  ];
  const staffPerms = [
    'orders.process', 'inventory.update', 'support.chat'
  ];

  const defaultRoles = [
    {
      name: 'admin',
      displayName: 'Quản trị viên tối cao',
      description: 'Toàn quyền cấu hình hệ thống, quản lý tài khoản quản trị, vai trò và phân quyền.',
      permissions: allPerms,
      isSystem: true
    },
    {
      name: 'manager',
      displayName: 'Quản lý cửa hàng',
      description: 'Quản lý nhân viên, thực đơn món ăn, danh mục, kho hàng, nhà cung cấp, báo cáo.',
      permissions: managerPerms,
      isSystem: true
    },
    {
      name: 'staff',
      displayName: 'Nhân viên vận hành',
      description: 'Xử lý đơn hàng được giao, cập nhật trạng thái chế biến/giao hàng, hỗ trợ chat khách.',
      permissions: staffPerms,
      isSystem: true
    },
    {
      name: 'customer',
      displayName: 'Khách hàng',
      description: 'Đặt món ăn, theo dõi đơn hàng, tích điểm và trò chuyện tư vấn.',
      permissions: [],
      isSystem: true
    }
  ];

  for (const r of defaultRoles) {
    await Role.findOneAndUpdate({ name: r.name }, r, { upsert: true, new: true });
  }
  console.log('[Seeder] Khởi tạo xong Roles & Permissions!');
};

module.exports = seedRolesAndPermissions;
