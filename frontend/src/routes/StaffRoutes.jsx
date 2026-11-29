import React from 'react';
import { Route } from 'react-router-dom';
import StaffLayout from '../layouts/StaffLayout';
import StaffDashboard from '../pages/staff/StaffDashboard';
import AssignedOrders from '../pages/staff/AssignedOrders';
import OrderProcessing from '../pages/staff/OrderProcessing';
import StockUpdate from '../pages/staff/StockUpdate';
import CustomerSupport from '../pages/staff/CustomerSupport';

const StaffRoutes = (
  <Route path="staff" element={<StaffLayout />}>
    <Route index element={<StaffDashboard />} />
    <Route path="assigned-orders" element={<AssignedOrders />} />
    <Route path="processing" element={<OrderProcessing />} />
    <Route path="stock" element={<StockUpdate />} />
    <Route path="support" element={<CustomerSupport />} />
  </Route>
);

export default StaffRoutes;
