const Order = require('../../models/Order');
const Conversation = require('../../models/Conversation');
const { successResponse, errorResponse } = require('../../utils/response');

module.exports = async (req, res) => {
  try {
    const staffId = req.user._id;

    const [assignedOrders, activeSupportCount, readyToShipCount] = await Promise.all([
      Order.find({
        $or: [{ assignedStaff: staffId }, { orderStatus: { $in: ['confirmed', 'preparing'] } }]
      }).sort({ createdAt: -1 }).limit(10),
      Conversation.countDocuments({ status: 'open' }),
      Order.countDocuments({ orderStatus: 'delivering' })
    ]);

    return successResponse(res, {
      assignedOrders,
      activeSupportCount,
      readyToShipCount
    }, 'Staff Dashboard Data');
  } catch (err) {
    return errorResponse(res, err.message, 400);
  }
};
