import { api } from '../apiClient'

export const programSubCyclesMethods = {
    getAll: (params, headers) => api.get('/api/programs/sub-cycles', { params, headers }),
    create: (data, headers) => api.post('/api/programs/sub-cycles', data, { headers }),
    delete: (id, headers) => api.delete(`/api/programs/sub-cycles/${id}`, { headers }),
    update: (id, data, headers) => api.put(`/api/programs/sub-cycles/${id}`, data, { headers })
}
