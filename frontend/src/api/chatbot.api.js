import axiosClient from './axiosClient';

export const chatbotApi = {
  sendMessage: (data) => axiosClient.post('/chatbot/message', data),
  getHistory: (convId) => axiosClient.get(`/chatbot/history/${convId}`),
  getConversations: () => axiosClient.get('/chatbot/conversations')
};
