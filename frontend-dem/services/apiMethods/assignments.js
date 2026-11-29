import { api } from '../apiClient'

export const assignmentsMethods = {
    getAll: (params) => api.get('/api/assignments', { params }),
    getById: (id) => api.get(`/api/assignments/${id}`),
    create: (data) => api.post('/api/assignments', data),
    update: (id, data) => api.put(`/api/assignments/${id}`, data),
    delete: (id) => api.delete(`/api/assignments/${id}`),
    getExpertWorkload: (expertId) => api.get(`/api/assignments/evaluator-workload/${expertId}`),
    getStats: () => api.get('/api/assignments/stats'),
    accept: (id) => api.post(`/api/assignments/${id}/accept`),
    reject: (id, responseNote) => api.post(`/api/assignments/${id}/reject`, { responseNote }),
    cancel: (id, responseNote) => api.post(`/api/assignments/${id}/cancel`, { responseNote }),
    getWorkload: (expertId) =>
        api.get('/api/assignments/evaluator-workload', { params: { expertId } }),
    getUpcomingDeadlines: (academicYearId, days) =>
        api.get('/api/assignments/upcoming-deadlines', { params: { days } }),

    bulkCreate: (data) => api.post('/api/assignments/bulk-create', data)
}
