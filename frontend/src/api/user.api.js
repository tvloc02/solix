import axiosClient from './axiosClient';

export const userApi = {
  getUsers: (params) => axiosClient.get('/users', { params }),
  create: (data) => axiosClient.post('/users', data),
  update: (id, data) => axiosClient.put(`/users/${id}`, data),
  delete: (id) => axiosClient.delete(`/users/${id}`),
  getRoles: () => axiosClient.get('/roles'),
  getPermissions: () => axiosClient.get('/roles/permissions'),
  updateRole: (id, permissions) => axiosClient.put(`/roles/${id}`, { permissions }),
  getAuditLogs: (params) => {
    const p = typeof params === 'object' ? params : { limit: params || 20 };
    return axiosClient.get('/audit-logs', { params: p });
  }
};
