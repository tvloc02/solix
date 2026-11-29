const orderService = require('./order.service');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = {
  create: async (req, res) => {
    try {
      const userId = req.user ? req.user._id : null;
      const order = await orderService.createOrder(userId, req.body, req);
      return successResponse(res, order, 'Đặt hàng thành công! Đơn hàng đang được chuẩn bị.', 201);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },

  list: async (req, res) => {
    try {
      const query = { ...req.query };
      // If customer, only see own orders
      if (req.user && req.user.role === 'customer') {
        query.customerId = req.user._id;
      }
      // If staff and wants assigned
      if (req.user && req.user.role === 'staff' && req.query.onlyAssigned === 'true') {
        query.staffId = req.user._id;
      }

      const orders = await orderService.listOrders(query);
      return successResponse(res, orders, 'Danh sách đơn hàng');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },

  getById: async (req, res) => {
    try {
      const order = await orderService.getOrderById(req.params.id);
      return successResponse(res, order, 'Chi tiết đơn hàng');
    } catch (err) {
      return errorResponse(res, err.message, 404);
    }
  },

  trackByCode: async (req, res) => {
    try {
      const order = await orderService.getOrderByCode(req.params.code);
      return successResponse(res, order, 'Theo dõi tiến độ đơn hàng');
    } catch (err) {
      return errorResponse(res, err.message, 404);
    }
  },

  updateStatus: async (req, res) => {
    try {
      const order = await orderService.updateStatus(req.params.id, req.body, req);
      return successResponse(res, order, 'Cập nhật trạng thái đơn hàng thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },

  assignStaff: async (req, res) => {
    try {
      const order = await orderService.assignStaff(req.params.id, req.body.staffId, req);
      return successResponse(res, order, 'Phân công nhân viên xử lý thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
