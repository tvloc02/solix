const User = require('../../models/User');
const Order = require('../../models/Order');
const AuditLog = require('../../models/AuditLog');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = async (req, res) => {
  try {
    const [managersCount, staffCount, customersCount, totalRevenueResult, recentLogs] = await Promise.all([
      User.countDocuments({ role: 'manager' }),
      User.countDocuments({ role: 'staff' }),
      User.countDocuments({ role: 'customer' }),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'cancelled' } } },
        { $group: { _id: null, total: { $sum: '$finalAmount' } } }
      ]),
      AuditLog.find().sort({ createdAt: -1 }).limit(10)
    ]);

    const totalRevenue = totalRevenueResult[0] ? totalRevenueResult[0].total : 0;

    return successResponse(res, {
      managersCount,
      staffCount,
      customersCount,
      totalRevenue,
      recentLogs,
      systemHealth: '100% Ổn định'
    }, 'Admin Dashboard Data');
  } catch (err) {
    return errorResponse(res, err.message, 400);
  }
};
