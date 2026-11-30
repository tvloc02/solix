import React from 'react';
import { Route } from 'react-router-dom';
import ManagerLayout from '../layouts/ManagerLayout';
import ManagerDashboard from '../pages/manager/ManagerDashboard';
import StaffManagement from '../pages/manager/StaffManagement';
import ProductManagement from '../pages/manager/ProductManagement';
import CategoryManagement from '../pages/manager/CategoryManagement';
import CategoryIconConfig from '../pages/admin/CategoryIconConfig';
import OrderManagement from '../pages/manager/OrderManagement';
import InventoryManagement from '../pages/manager/InventoryManagement';
import SupplierManagement from '../pages/manager/SupplierManagement';
import PurchaseOrderManagement from '../pages/manager/PurchaseOrderManagement';
import CouponManagement from '../pages/manager/CouponManagement';
import CustomerManagement from '../pages/manager/CustomerManagement';
import RevenueReports from '../pages/manager/RevenueReports';
import InformationManagement from '../pages/admin/InformationManagement';

const ManagerRoutes = (
  <Route path="manager" element={<ManagerLayout />}>
    <Route index element={<ManagerDashboard />} />
    <Route path="orders" element={<OrderManagement />} />
    <Route path="products" element={<ProductManagement />} />
    <Route path="categories" element={<CategoryManagement />} />
    <Route path="categories/icons" element={<CategoryIconConfig />} />
    <Route path="information" element={<InformationManagement />} />
    <Route path="coupons" element={<CouponManagement />} />
    <Route path="inventory" element={<InventoryManagement />} />
    <Route path="suppliers" element={<SupplierManagement />} />
    <Route path="purchase-orders" element={<PurchaseOrderManagement />} />
    <Route path="staff" element={<StaffManagement />} />
    <Route path="customers" element={<CustomerManagement />} />
    <Route path="reports" element={<RevenueReports />} />
  </Route>
);

export default ManagerRoutes;
