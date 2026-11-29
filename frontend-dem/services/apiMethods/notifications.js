import { api } from '../apiClient'

export const notificationsMethods = {
    getAll: (params) => api.get('/api/notifications', { params }),
    getById: (id) => api.get(`/api/notifications/${id}`),
    markAsRead: (id) => api.post(`/api/notifications/${id}/read`),
    markAllAsRead: () => api.post('/api/notifications/mark-all-read'),
    delete: (id) => api.delete(`/api/notifications/${id}`),
    getUnreadCount: () => api.get('/api/notifications/unread-count'),
    getStats: () => api.get('/api/notifications/stats')
}
