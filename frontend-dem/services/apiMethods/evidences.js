import { api } from '../apiClient'

export const evidencesMethods = {
    getAll: (params) => api.get('/api/evidences', { params }),
    getById: (id) => api.get(`/api/evidences/${id}`),
    create: (data) => api.post('/api/evidences', data),
    update: (id, data) => api.put(`/api/evidences/${id}`, data),
    delete: (id) => api.delete(`/api/evidences/${id}`),
    bulkDelete: (ids) => api.post('/api/evidences/bulk-delete', { ids }),
    search: (params) => api.get('/api/evidences/search', { params }),
    getFullTree: (programId, programSubCycleId, academicYearId) =>
        api.get('/api/evidences/full-tree', {
            params: {
                programId,
                ...(academicYearId ? { academicYearId } : {}),
                ...(programSubCycleId ? { programSubCycleId } : {})
            }
        }),
    getStatistics: () => api.get('/api/evidences/statistics'),
    generateCode: (standardCode, criteriaCode) =>
        api.post('/api/evidences/generate-code', { standardCode, criteriaCode }),
    copy: (id, targetAcademicYearId, targetStandardId, targetCriteriaId) =>
        api.post(`/api/evidences/${id}/copy`, {
            targetAcademicYearId,
            targetStandardId,
            targetCriteriaId
        }),
    move: (id, data) =>
        api.post(`/api/evidences/${id}/move`, data),
    import: (formData) => {
        return api.post('/api/evidences/import', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        })
    },
    export: (params) => api.get('/api/evidences/export', {
        params,
        responseType: 'blob'
    }),
    exportData: (params) =>
        api.get('/api/evidences/export', {
            params,
            responseType: 'blob'
        }),
    exportTree: (params) =>
        api.get('/api/evidences/tree/export', {
            params,
            responseType: 'blob'
        }),
    download: (id, format = 'html') => api.get(`/api/reports/${id}/download`, {
        params: { format },
        responseType: 'arraybuffer'
    }),
}
