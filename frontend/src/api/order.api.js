import axiosClient from './axiosClient';

export const orderApi = {
  createOrder: (data) => axiosClient.post('/orders/checkout', data),
  getOrders: (params) => axiosClient.get('/orders', { params }),
  getById: (id) => axiosClient.get(`/orders/${id}`),
  trackCode: (code) => axiosClient.get(`/orders/track/${code}`),
  updateStatus: (id, data) => axiosClient.patch(`/orders/${id}/status`, data),
  assignStaff: (id, staffId) => axiosClient.patch(`/orders/${id}/assign`, { staffId }),
  checkCoupon: (code, amount) => axiosClient.post('/coupons/check', { code, amount })
};
