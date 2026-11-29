import { api } from '../apiClient'

export const reportsMethods = {
    getAll: (params) => api.get('/api/reports', { params }),
    getById: (id) => api.get(`/api/reports/${id}`),
    create: (data) => api.post('/api/reports', data),
    update: (id, data) => api.put(`/api/reports/${id}`, data),
    delete: (id) => api.delete(`/api/reports/${id}`),

    publish: (id) => api.post(`/api/reports/${id}/publish`),
    unpublish: (id) => api.post(`/api/reports/${id}/unpublish`),
    approve: (id) => api.post(`/api/reports/${id}/approve`),
    reject: (id, data = {}) => api.post(`/api/reports/${id}/reject`, data),
    makePublic: (id) => api.post(`/api/reports/${id}/make-public`),
    retractPublic: (id) => api.post(`/api/reports/${id}/retract-public`),
    acceptRejection: (id) => api.post(`/api/reports/${id}/accept-rejection`),

    submitReportToTask: (id, data) => api.post(`/api/reports/${id}/submit-to-task`, data),

    requestEditPermission: (id) => api.post(`/api/reports/${id}/request-edit-permission`),
    getEditRequests: (id) => api.get(`/api/reports/${id}/edit-requests`),
    approveEditRequest: (id, data) => api.post(`/api/reports/${id}/edit-requests/approve`, data),
    rejectEditRequest: (id, data) => api.post(`/api/reports/${id}/edit-requests/reject`, data),

    uploadFile: (id, file) => {
        const formData = new FormData()
        formData.append('file', file)
        return api.post(`/api/reports/${id}/upload-file`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        })
    },
    downloadFile: (id) => api.get(`/api/reports/${id}/download-file`, { responseType: 'blob' }),
    download: (id, format = 'html') => api.get(`/api/reports/${id}/download`, { params: { format }, responseType: 'blob' }),
    convertFileToContent: (id) => api.post(`/api/reports/${id}/convert-file-to-content`),

    assignReporter: (id, reporterIds) => api.post(`/api/reports/${id}/assign-reporter`, { reporterIds }),

    getVersions: (id) => api.get(`/api/reports/${id}/versions`),
    addVersion: (id, data) => api.post(`/api/reports/${id}/versions`, data),

    getComments: (id) => api.get(`/api/reports/${id}/comments`),
    addComment: (id, data) => api.post(`/api/reports/${id}/comments`, data),
    resolveComment: (id, commentId) => api.put(`/api/reports/${id}/comments/${commentId}/resolve`),
    deleteComment: (id, commentId) => api.delete(`/api/reports/${id}/comments/${commentId}`),
    addCommentResponse: (id, commentId, data) => api.post(`/api/reports/${id}/comments/${commentId}/response`, data),

    getEvidences: (id) => api.get(`/api/reports/${id}/evidences`),

    getByTask: (params) => api.get('/api/reports/by-task', { params }),
    getByStandardCriteria: (params) => api.get('/api/reports/by-standard-criteria', { params }),
    getStats: (params) => api.get('/api/reports/stats', { params }),

    getInsertable: (params) => api.get('/api/reports/insertable', { params }),

    getEvaluators: (id) => api.get(`/api/reports/${id}/evaluators`),
    notifyEvaluators: (id, evaluatorIds) => api.post(`/api/reports/${id}/notify-evaluators`, { evaluatorIds }),
}
