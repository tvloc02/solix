const cartService = require('./cart.service');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = {
  getCart: async (req, res) => {
    try {
      const cart = await cartService.getCart(req.user._id);
      return successResponse(res, cart, 'Lấy giỏ hàng thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  addToCart: async (req, res) => {
    try {
      const cart = await cartService.addToCart(req.user._id, req.body);
      return successResponse(res, cart, 'Đã thêm món vào giỏ hàng');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  updateQuantity: async (req, res) => {
    try {
      const cart = await cartService.updateItemQuantity(req.user._id, req.body);
      return successResponse(res, cart, 'Cập nhật số lượng thành công');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  removeItem: async (req, res) => {
    try {
      const cart = await cartService.removeItem(req.user._id, req.params.itemId);
      return successResponse(res, cart, 'Đã xóa món khỏi giỏ');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  },
  clearCart: async (req, res) => {
    try {
      const result = await cartService.clearCart(req.user._id);
      return successResponse(res, result, 'Đã làm trống giỏ hàng');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
};
