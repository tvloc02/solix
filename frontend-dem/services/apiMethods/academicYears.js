import { api } from '../apiClient'

export const academicYearsMethods = {
    getAll: (params) => api.get('/api/academic-years', { params }),
    getAllList: () => api.get('/api/academic-years/all'),
    getByProgram: (programId) => api.get('/api/academic-years/by-program', { params: { programId } }),
    getCurrent: () => api.get('/api/academic-years/current'),
    getById: (id) => api.get(`/api/academic-years/${id}`),
    create: (data) => api.post('/api/academic-years', data),
    update: (id, data) => api.put(`/api/academic-years/${id}`, data),
    delete: (id) => api.delete(`/api/academic-years/${id}`),
    setCurrent: (id) => api.post(`/api/academic-years/${id}/set-current`)
}
