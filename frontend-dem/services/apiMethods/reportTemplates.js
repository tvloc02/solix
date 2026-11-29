import { api } from '../apiClient'

export const reportTemplatesMethods = {
    getAll: (params) => api.get('/api/report-templates', { params }),
    getById: (id) => api.get(`/api/report-templates/${id}`),
    create: (data) => api.post('/api/report-templates', data),
    update: (id, data) => api.put(`/api/report-templates/${id}`, data),
    delete: (id) => api.delete(`/api/report-templates/${id}`),
}
