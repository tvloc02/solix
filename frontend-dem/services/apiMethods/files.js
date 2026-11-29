import { api } from '../apiClient'

export const filesMethods = {
    uploadMultiple: async (files, evidenceId, parentFolderId = null) => {
        const formData = new FormData()
        files.forEach(file => {
            formData.append('files', file)
        })
        if (parentFolderId) {
            formData.append('parentFolderId', parentFolderId)
        }
        return api.post(`/api/files/upload/${evidenceId}`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        })
    },

    createLink: (evidenceId, payload) => {
        return api.post(`/api/files/link/${evidenceId}`, payload)
    },

    download: (fileId) => {
        return api.get(`/api/files/download/${fileId}`, {
            responseType: 'blob'
        })
    },

    stream: (fileId) => {
        return api.get(`/api/files/stream/${fileId}`, {
            responseType: 'blob'
        })
    },

    delete: (fileId) => {
        return api.delete(`/api/files/${fileId}`)
    },

    getInfo: (fileId) => {
        return api.get(`/api/files/${fileId}/info`)
    },

    getContent: (fileId) => {
        return api.get(`/api/files/${fileId}/content`)
    },

    summarize: (fileId) => {
        return api.post(`/api/files/${fileId}/summarize`)
    },

    updateSummary: (fileId, summary) => {
        return api.put(`/api/files/${fileId}/summary`, { summary })
    },

    reprocess: (fileId) => {
        return api.post(`/api/files/${fileId}/reprocess`)
    },

    getByEvidence: (evidenceId, params = {}) => {
        return api.get(`/api/files/evidence/${evidenceId}`, { params })
    },

    search: (params) => {
        return api.get('/api/files/search', { params })
    },

    getStatistics: (evidenceId) => {
        return api.get(`/api/files/statistics/${evidenceId}`)
    },

    move: (fileId, targetFolderId) => {
        return api.put(`/api/files/${fileId}/move`, { targetFolderId })
    },

    semanticSearch: (payload) => {
        return api.post('/api/files/semantic-search', payload)
    }
}
