module.exports = {
  validateCheckout: (body) => {
    const errors = {};
    if (!body.customerInfo || !body.customerInfo.fullName) errors.fullName = 'Vui lòng nhập họ tên người nhận';
    if (!body.customerInfo || !body.customerInfo.phone) errors.phone = 'Vui lòng nhập số điện thoại';
    if (!body.customerInfo || !body.customerInfo.address) errors.address = 'Vui lòng nhập địa chỉ giao hàng';
    if (!body.items || body.items.length === 0) errors.items = 'Giỏ hàng đang trống';
    return Object.keys(errors).length ? errors : null;
  }
};
