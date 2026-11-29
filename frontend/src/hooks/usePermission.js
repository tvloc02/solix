import { useAuth } from './useAuth';
import { hasPermission } from '../utils/permissions';

export const usePermission = () => {
  const { user } = useAuth();
  return {
    isAdmin: user?.role === 'admin',
    isManager: user?.role === 'manager' || user?.role === 'admin',
    isStaff: user?.role === 'staff' || user?.role === 'manager' || user?.role === 'admin',
    isCustomer: user?.role === 'customer',
    checkRole: (roles) => hasPermission(user, roles)
  };
};
