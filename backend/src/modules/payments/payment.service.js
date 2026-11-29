const Payment = require('../../models/Payment');
const Order = require('../../models/Order');

module.exports = {
  processPayment: async ({ orderId, method, amount }) => {
    const order = await Order.findById(orderId);
    if (!order) throw new Error('Không tìm thấy đơn hàng.');

    const payment = await Payment.create({
      order: orderId,
      amount: amount || order.finalAmount,
      method: method || 'COD',
      status: method === 'COD' ? 'pending' : 'completed',
      transactionId: `TXN_${Date.now()}`,
      paidAt: method !== 'COD' ? new Date() : null
    });

    if (method !== 'COD') {
      order.paymentStatus = 'paid';
      await order.save();
    }
    return payment;
  }
};
