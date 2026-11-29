import { api } from '../apiClient'

export const permissionsMethods = {
    canEditStandard: (standardId, academicYearId) =>
        api.get(`/api/permissions/can-edit-standard/${standardId}`, { params: { academicYearId } }),
    canEditCriteria: (criteriaId, academicYearId) =>
        api.get(`/api/permissions/can-edit-criteria/${criteriaId}`, { params: { academicYearId } }),
    canUploadEvidence: (criteriaId, academicYearId) =>
        api.get(`/api/permissions/can-upload-evidence/${criteriaId}`, { params: { academicYearId } }),
    canAssignReporters: (standardId, criteriaId, academicYearId) =>
        api.get('/api/permissions/can-assign-reporters', {
            params: {
                standardId: standardId || null,
                criteriaId: criteriaId || null,
                academicYearId
            }
        }),
    canWriteReport: (reportType, academicYearId, standardId, criteriaId) =>
        api.get('/api/permissions/can-write-report', {
            params: {
                reportType,
                academicYearId,
                standardId: standardId || null,
                criteriaId: criteriaId || null
            }
        }),
    hasWritePermission: () =>
        api.get('/api/permissions/has-write-permission')
}
