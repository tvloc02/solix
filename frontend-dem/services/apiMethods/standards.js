import { api } from '../apiClient'

export const standardsMethods = {
    getAll: (params) => api.get('/api/standards', { params }),
    getByProgram: (programId) => api.get('/api/standards', { params: { programId } }),
    getById: (id) => api.get(`/api/standards/${id}`),
    create: (data) => api.post('/api/standards', data),
    update: (id, data) => api.put(`/api/standards/${id}`, data),
    delete: (id) => api.delete(`/api/standards/${id}`),
    getStandardsByProgramAndOrg: (params) =>
        api.get('/api/standards/by-program-org', { params })
}
