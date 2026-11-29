module.exports = {
  ROLES: {
    ADMIN: 'admin',
    MANAGER: 'manager',
    STAFF: 'staff',
    CUSTOMER: 'customer'
  },
  ORDER_STATUS: {
    PENDING: 'pending',
    CONFIRMED: 'confirmed',
    PREPARING: 'preparing',
    DELIVERING: 'delivering',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled'
  },
  PAYMENT_METHODS: {
    COD: 'COD',
    BANKING: 'BANKING',
    MOMO: 'MOMO'
  },
  PERMISSIONS: [
    { code: 'users.manage', name: 'Quản lý người dùng', group: 'users' },
    { code: 'roles.manage', name: 'Quản lý vai trò & quyền hạn', group: 'roles' },
    { code: 'settings.manage', name: 'Quản trị cấu hình hệ thống', group: 'settings' },
    { code: 'audit.view', name: 'Xem nhật ký hoạt động', group: 'audit' },
    { code: 'products.manage', name: 'Quản lý sản phẩm', group: 'products' },
    { code: 'categories.manage', name: 'Quản lý danh mục', group: 'categories' },
    { code: 'orders.manage', name: 'Quản lý đơn hàng', group: 'orders' },
    { code: 'orders.process', name: 'Xử lý đơn hàng được giao', group: 'orders' },
    { code: 'inventory.manage', name: 'Quản lý kho hàng', group: 'inventory' },
    { code: 'inventory.update', name: 'Cập nhật tồn kho', group: 'inventory' },
    { code: 'coupons.manage', name: 'Quản lý mã giảm giá', group: 'coupons' },
    { code: 'suppliers.manage', name: 'Quản lý nhà cung cấp', group: 'suppliers' },
    { code: 'reports.view', name: 'Xem báo cáo doanh thu & vận hành', group: 'reports' },
    { code: 'support.chat', name: 'Hỗ trợ trò chuyện khách hàng', group: 'support' }
  ]
};
