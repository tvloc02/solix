import { api } from '../apiClient'

export const systemMethods = {
    getStats: () => api.get('/api/system/stats'),
    getHealth: () => api.get('/api/system/health'),

    getEvidenceFilesForConfig: (params) => api.get('/api/system/evidence-files', { params }),
    updateEvidenceFileSummaryForConfig: (id, data) => api.put(`/api/system/evidence-files/${id}/summary`, data),

    getMailConfig: () => api.get('/api/system/mail-config'),
    updateMailConfig: (data) => api.post('/api/system/mail-config', data),
    deleteMailConfig: () => api.delete('/api/system/mail-config'),
    testEmail: (data) => api.post('/api/system/test-email', data),
    getMailLogs: (params) => api.get('/api/system/mail-logs', { params }),
}
