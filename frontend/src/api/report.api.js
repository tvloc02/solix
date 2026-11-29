import axiosClient from './axiosClient';

export const reportApi = {
  getOverview: () => axiosClient.get('/reports/overview'),
  getAdminDashboard: () => axiosClient.get('/dashboard/admin'),
  getManagerDashboard: () => axiosClient.get('/dashboard/manager'),
  getStaffDashboard: () => axiosClient.get('/dashboard/staff'),
  getSettings: () => axiosClient.get('/settings'),
  updateSettings: (data) => axiosClient.put('/settings', data)
};
