import { api } from '../apiClient'

export const aiProvidersMethods = {
    list: () => api.get('/api/system/ai-providers'),
    create: (data) => api.post('/api/system/ai-providers', data),
    update: (id, data) => api.put(`/api/system/ai-providers/${id}`, data),
    remove: (id) => api.delete(`/api/system/ai-providers/${id}`),
    setDefault: (id) => api.post(`/api/system/ai-providers/${id}/set-default`),
    test: (id) => api.post(`/api/system/ai-providers/${id}/test`),
    fetchModels: (data) => api.post('/api/system/ai-providers/fetch-models', data),
}
