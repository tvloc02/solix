import { api } from '../apiClient'

export const criteriaAiMethods = {
    suggest: (data) => api.post('/api/criteria-ai/suggest', data, { timeout: 120000 }),
    evaluate: (data) => api.post('/api/criteria-ai/evaluate', data, { timeout: 120000 }),
}
