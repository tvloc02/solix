import { api } from '../apiClient'

export const evaluationsMethods = {
    getAll: (params) => api.get('/api/evaluations', { params }),
    getById: (id) => api.get(`/api/evaluations/${id}`),
    create: (data) => api.post('/api/evaluations', data),
    update: (id, data) => api.put(`/api/evaluations/${id}`, data),
    submit: (id) => api.post(`/api/evaluations/${id}/submit`),
    review: (id, data) => api.post(`/api/evaluations/${id}/review`, data),
    finalize: (id, data) => api.post(`/api/evaluations/${id}/finalize`, data),
    autoSave: (id, data) => api.put(`/api/evaluations/${id}/auto-save`, data),
    getEvaluatorStats: (evaluatorId) => api.get(`/api/evaluations/stats/evaluator/${evaluatorId}`),
    getSystemStats: () => api.get('/api/evaluations/stats/system'),
    getAverageScoreByReport: (reportId) => api.get(`/api/evaluations/stats/report/${reportId}`),

    downloadTemplate: (assignmentId) => api.get('/api/evaluations/template', {
        params: { assignmentId },
        responseType: 'blob'
    }),

    importExcel: (assignmentId, file) => {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('assignmentId', assignmentId)
        return api.post('/api/evaluations/import', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        })
    }
}
