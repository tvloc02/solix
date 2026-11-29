import { api } from '../apiClient'

export const usersMethods = {
    getProfile: () => api.get('/api/authC/me'),
    updateProfile: (data) => api.put('/api/authC/profile', data),
    getAll: (params) => api.get('/api/users', { params }),
    getById: (id) => api.get(`/api/users/${id}`),
    create: (data) => api.post('/api/users', data),
    update: (id, data) => api.put(`/api/users/${id}`, data),
    delete: (id) => api.delete(`/api/users/${id}`),
    bulkImport: (file, options = {}) => {
        const formData = new FormData()
        formData.append('file', file)

        // Gửi thêm thông tin cấu hình import (ví dụ roles, status)
        Object.entries(options).forEach(([key, value]) => {
            if (Array.isArray(value)) {
                value.forEach(v => formData.append(`${key}[]`, v))
            } else if (value !== undefined && value !== null) {
                formData.append(key, value)
            }
        })

        return api.post('/api/users/bulk-import', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        })
    },
    export: () => api.get('/api/users/export', { responseType: 'blob' }),
    exportTemplate: () => api.get('/api/users/export-template', { responseType: 'blob' })
}
