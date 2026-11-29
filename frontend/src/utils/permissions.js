export const ROLE_NAMES = {
  admin: 'Quản trị viên tối cao',
  manager: 'Quản lý cửa hàng',
  staff: 'Nhân viên vận hành',
  customer: 'Khách hàng'
};

export const hasPermission = (user, requiredRole) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (Array.isArray(requiredRole)) {
    return requiredRole.includes(user.role);
  }
  return user.role === requiredRole;
};
