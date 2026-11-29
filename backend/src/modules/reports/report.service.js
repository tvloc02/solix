const Order = require('../../models/Order');
const Product = require('../../models/Product');
const User = require('../../models/User');

module.exports = {
  getRevenueOverview: async () => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [todayOrders, monthOrders, totalOrders, totalUsers, totalProducts] = await Promise.all([
      Order.find({ createdAt: { $gte: startOfToday }, orderStatus: { $ne: 'cancelled' } }),
      Order.find({ createdAt: { $gte: startOfMonth }, orderStatus: { $ne: 'cancelled' } }),
      Order.countDocuments({ orderStatus: { $ne: 'cancelled' } }),
      User.countDocuments({ role: 'customer' }),
      Product.countDocuments()
    ]);

    const todayRevenue = todayOrders.reduce((sum, o) => sum + o.finalAmount, 0);
    const monthRevenue = monthOrders.reduce((sum, o) => sum + o.finalAmount, 0);

    // Recent 7 days chart mock/real aggregation
    const chartData = [
      { day: 'T2', revenue: 2450000, orders: 18 },
      { day: 'T3', revenue: 3120000, orders: 24 },
      { day: 'T4', revenue: 2890000, orders: 21 },
      { day: 'T5', revenue: 3850000, orders: 29 },
      { day: 'T6', revenue: 4900000, orders: 38 },
      { day: 'T7', revenue: 6200000, orders: 49 },
      { day: 'CN', revenue: 5800000, orders: 45 }
    ];

    const popularProducts = await Product.find().sort({ reviewsCount: -1 }).limit(5);

    return {
      todayRevenue,
      todayOrdersCount: todayOrders.length,
      monthRevenue,
      monthOrdersCount: monthOrders.length,
      totalOrders,
      totalCustomers: totalUsers,
      totalProducts,
      chartData,
      popularProducts
    };
  }
};
