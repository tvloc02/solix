const Order = require('../../models/Order');
const Product = require('../../models/Product');
const Inventory = require('../../models/Inventory');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = async (req, res) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [pendingOrders, todayOrders, lowStockCount, totalProducts, recentOrders] = await Promise.all([
      Order.countDocuments({ orderStatus: 'pending' }),
      Order.find({ createdAt: { $gte: startOfToday }, orderStatus: { $ne: 'cancelled' } }),
      Inventory.countDocuments({ $expr: { $lte: ['$currentStock', '$minStockLevel'] } }),
      Product.countDocuments(),
      Order.find().sort({ createdAt: -1 }).limit(5)
    ]);

    const todaySales = todayOrders.reduce((sum, o) => sum + o.finalAmount, 0);

    return successResponse(res, {
      pendingOrders,
      todayOrdersCount: todayOrders.length,
      todaySales,
      lowStockCount,
      totalProducts,
      recentOrders
    }, 'Manager Dashboard Data');
  } catch (err) {
    return errorResponse(res, err.message, 400);
  }
};
