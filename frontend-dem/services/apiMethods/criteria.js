import { api } from '../apiClient'

export const criteriaMethods = {
    getAll: (params) => api.get('/api/criteria', { params }),
    getById: (id) => api.get(`/api/criteria/${id}`),
    create: (data, headers) => api.post('/api/criteria', data, headers ? { headers } : undefined),
    update: (id, data, headers) => api.put(`/api/criteria/${id}`, data, headers ? { headers } : undefined),
    delete: (id) => api.delete(`/api/criteria/${id}`),
    getByStandard: (standardId) => api.get('/api/criteria/by-standard', { params: { standardId } }),
    getByProgram: (programId) =>
        api.get('/api/criteria', { params: { programId } }),
    import: (formData) => api.post('/api/criteria/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    bulkImport: (formData) => api.post('/api/criteria/bulk-import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    })
}
