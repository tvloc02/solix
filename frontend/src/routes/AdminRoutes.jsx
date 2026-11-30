import React from 'react';
import { Route } from 'react-router-dom';
import AdminLayout from '../layouts/AdminLayout';
import AdminDashboard from '../pages/admin/AdminDashboard';
import AccountManagement from '../pages/admin/AccountManagement';
import ManagerManagement from '../pages/admin/ManagerManagement';
import RoleManagement from '../pages/admin/RoleManagement';
import PermissionManagement from '../pages/admin/PermissionManagement';
import SystemSettings from '../pages/admin/SystemSettings';
import SystemReports from '../pages/admin/SystemReports';
import AuditLogs from '../pages/admin/AuditLogs';
import CategoryManagement from '../pages/manager/CategoryManagement';
import CategoryIconConfig from '../pages/admin/CategoryIconConfig';
import ProductManagement from '../pages/manager/ProductManagement';
import OrderManagement from '../pages/manager/OrderManagement';
import StaffManagement from '../pages/manager/StaffManagement';
import CustomerManagement from '../pages/manager/CustomerManagement';
import InformationManagement from '../pages/admin/InformationManagement';

const AdminRoutes = (
  <Route path="admin" element={<AdminLayout />}>
    <Route index element={<AdminDashboard />} />
    <Route path="categories" element={<CategoryManagement />} />
    <Route path="categories/icons" element={<CategoryIconConfig />} />
    <Route path="products" element={<ProductManagement />} />
    <Route path="orders" element={<OrderManagement />} />
    <Route path="information" element={<InformationManagement />} />
    <Route path="accounts" element={<AccountManagement />} />
    <Route path="customers" element={<CustomerManagement />} />
    <Route path="staff" element={<StaffManagement />} />
    <Route path="managers" element={<ManagerManagement />} />
    <Route path="roles" element={<RoleManagement />} />
    <Route path="permissions" element={<PermissionManagement />} />
    <Route path="settings" element={<SystemSettings />} />
    <Route path="reports" element={<SystemReports />} />
    <Route path="audit-logs" element={<AuditLogs />} />
  </Route>
);

export default AdminRoutes;
