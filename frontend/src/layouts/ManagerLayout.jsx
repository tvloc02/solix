import React, { useEffect } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import ManagementSidebar from '../components/management/ManagementSidebar';
import ManagementHeader from '../components/management/ManagementHeader';
import ManagementBreadcrumb from '../components/management/ManagementBreadcrumb';
import { useAuth } from '../hooks/useAuth';

const ManagerLayout = () => {
  const { user, loading } = useAuth();

  useEffect(() => {
    let savedTheme = localStorage.getItem('solix_mgmt_theme');
    if (!savedTheme || savedTheme === 'solix-gradient' || savedTheme === 'indigo-dark') {
      savedTheme = 'saas-enterprise';
      localStorage.setItem('solix_mgmt_theme', 'saas-enterprise');
    }
    document.body.setAttribute('data-mgmt-theme', savedTheme);
  }, []);

  if (loading) return null;
  if (!user || (user.role !== 'manager' && user.role !== 'admin')) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="mgmt-wrapper">
      <ManagementSidebar />
      <div className="mgmt-main">
        <ManagementHeader />
        <main className="mgmt-content">
          <ManagementBreadcrumb />
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default ManagerLayout;
