import { api } from '../apiClient'

export const programsMethods = {
    getAll: (params) => api.get('/api/programs', { params }),
    getGlobal: (params, headers) => api.get('/api/programs/global', { params, headers }),
    getById: (id) => api.get(`/api/programs/${id}`),
    create: (data) => api.post('/api/programs', data),
    update: (id, data) => api.put(`/api/programs/${id}`, data),
    delete: (id) => api.delete(`/api/programs/${id}`)
}
