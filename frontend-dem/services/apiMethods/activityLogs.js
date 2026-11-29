import { api } from '../apiClient'

export const activityLogsMethods = {
    getAll: (params) => api.get('/api/activity-logs', { params }),
    getUserActivity: (userId, params) => api.get(`/api/activity-logs/user/${userId}`, { params }),
    getAuditTrail: (targetType, targetId) => api.get(`/api/activity-logs/audit/${targetType}/${targetId}`),
    getStats: (params) => api.get('/api/activity-logs/stats', { params }),
    export: (params) => api.get('/api/activity-logs/export', { params, responseType: 'blob' }),
    bulkDelete: (ids) => api.delete('/api/activity-logs/bulk-delete', { data: { ids } }),
}
