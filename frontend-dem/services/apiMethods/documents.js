import { api } from '../apiClient'

export const documentsMethods = {
    list: (params = {}) => {
        return api.get('/api/documents', { params })
    },

    create: (payload) => {
        return api.post('/api/documents', payload, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        })
    },

    getById: (id) => {
        return api.get(`/api/documents/${id}`)
    },

    update: (id, payload) => {
        return api.patch(`/api/documents/${id}`, payload)
    },

    updateFile: (id, payload) => {
        return api.patch(`/api/documents/${id}/file`, payload, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        })
    },

    updateStatus: (id, status) => {
        return api.patch(`/api/documents/${id}/status`, { status })
    },

    delete: (id) => {
        return api.delete(`/api/documents/${id}`)
    }
}
