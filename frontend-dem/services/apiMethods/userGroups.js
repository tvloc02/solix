import { api } from '../apiClient'

export const userGroupsMethods = {
    getAll: (params) => api.get('/api/user-groups', { params }),
    getById: (id) => api.get(`/api/user-groups/${id}`),
    create: (data) => api.post('/api/user-groups', data),
    update: (id, data) => api.put(`/api/user-groups/${id}`, data),
    delete: (id) => api.delete(`/api/user-groups/${id}`),
    seed: () => api.post('/api/user-groups/seed')
}
