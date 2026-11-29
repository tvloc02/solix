import axiosClient from './axiosClient';

export const inventoryApi = {
  getList: () => axiosClient.get('/inventory'),
  updateStock: (productId, data) => axiosClient.post(`/inventory/${productId}/update`, data),
  getTransactions: (productId) => axiosClient.get('/inventory/transactions', { params: { productId } }),
  getSuppliers: () => axiosClient.get('/suppliers'),
  createSupplier: (data) => axiosClient.post('/suppliers', data),
  getPurchaseOrders: () => axiosClient.get('/purchase-orders'),
  createPurchaseOrder: (data) => axiosClient.post('/purchase-orders', data),
  receivePurchaseOrder: (id) => axiosClient.patch(`/purchase-orders/${id}/receive`)
};
