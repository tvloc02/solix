import { api } from '../apiClient'

export const programCyclesMethods = {
    getAll: (params, headers) => api.get('/api/programs/cycles', { params, headers }),
    create: (data, headers) => api.post('/api/programs/cycles', data, { headers }),
    createBulk: (data, headers) => api.post('/api/programs/cycles/bulk', data, { headers }),
    delete: (id, headers) => api.delete(`/api/programs/cycles/${id}`, { headers })
}
