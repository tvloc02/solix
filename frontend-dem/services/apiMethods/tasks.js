import { api } from '../apiClient'

export const tasksMethods = {
    getAll: (params) => api.get('/api/tasks', { params }),
    getCreatedTasks: (params) => api.get('/api/tasks/created', { params }),
    getAssignedTasks: (params) => api.get('/api/tasks/assigned', { params }),
    getByCode: (taskCode) => api.get('/api/tasks/by-code', { params: { taskCode } }),
    getById: (id) => api.get(`/api/tasks/${id}`),
    create: (data) => api.post('/api/tasks', data),
    delete: (id) => api.delete(`/api/tasks/${id}`),
    update: (id, data) => api.put(`/api/tasks/${id}`, data),
    getByCriteria: (criteriaId) => api.get('/api/tasks/by-criteria', { params: { criteriaId } }),
    reviewReport: (id, data) => api.post(`/api/tasks/${id}/review-report`, data),
    getProgress: (id) => api.get(`/api/tasks/${id}/progress`),
    updateProgressTicks: (id, data) => api.post(`/api/tasks/${id}/progress/ticks`, data),
    updateProgressLinks: (id, data) => api.post(`/api/tasks/${id}/progress/links`, data)
}
