module.exports = {
  sendOrderConfirmation: async (order, user) => {
    console.log(`[Email Service] Gửi email xác nhận đơn hàng #${order.orderCode} đến ${user ? user.email : order.customerInfo.phone}`);
    return true;
  },
  sendWelcomeEmail: async (email, name) => {
    console.log(`[Email Service] Gửi thư chào mừng thành viên mới: ${name} (${email})`);
    return true;
  }
};
