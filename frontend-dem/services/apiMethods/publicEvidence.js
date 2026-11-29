import { publicApi } from '../apiClient'

export const publicEvidenceMethods = {
    getByCode: (code) => publicApi.get(`/api/public/evidences/${code}`),
    getById: (id) => publicApi.get(`/api/public/evidences/id/${id}`)
}
