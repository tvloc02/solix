import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import StoreRoutes from './StoreRoutes';
import AdminRoutes from './AdminRoutes';
import ManagerRoutes from './ManagerRoutes';
import StaffRoutes from './StaffRoutes';

const AppRoutes = () => {
  return (
    <Routes>
      {StoreRoutes}
      {AdminRoutes}
      {ManagerRoutes}
      {StaffRoutes}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
