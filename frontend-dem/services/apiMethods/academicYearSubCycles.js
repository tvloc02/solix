import { api } from '../apiClient'

export const academicYearSubCyclesMethods = {
    getAll: (params, headers) => api.get('/api/academic-years/sub-cycles', { params, headers }),
    create: (data, headers) => api.post('/api/academic-years/sub-cycles', data, { headers }),
    update: (id, data, headers) => api.put(`/api/academic-years/sub-cycles/${id}`, data, { headers }),
    delete: (id, headers) => api.delete(`/api/academic-years/sub-cycles/${id}`, { headers })
}
