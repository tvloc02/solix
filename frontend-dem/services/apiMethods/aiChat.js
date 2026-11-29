import { api } from '../apiClient'

export const aiChatMethods = {
    sendMessage: (data) => api.post('/api/ai-chat', data),
    getChatHistory: (sessionId) => api.get(`/api/ai-chat/history/${sessionId}`),
    clearHistory: (sessionId) => api.delete(`/api/ai-chat/history/${sessionId}`),
    processFile: (formData) => api.post('/api/process-file', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 600000,
    }),
    getKnowledgeList: () => api.get('/api/knowledge-list'),
    getKnowledgeChunks: (id, limit) => api.get(`/api/knowledge/${id}/chunks`, { params: limit ? { limit } : undefined }),
    updateKnowledgeChunk: (id, chunkId, data) => api.put(`/api/knowledge/${id}/chunks/${chunkId}`, data),
    downloadKnowledge: (id) => api.get(`/api/knowledge/${id}/download`, { responseType: 'blob' }),
    reembedKnowledge: (id) => api.post(`/api/knowledge/${id}/re-embed`),
    reembedAllKnowledge: () => api.post('/api/knowledge/re-embed'),
    deleteKnowledge: (id) => api.delete(`/api/delete-knowledge/${id}`),
}
