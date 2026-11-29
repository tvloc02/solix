module.exports = {
  validateStockUpdate: (body) => {
    const errors = {};
    if (body.quantity === undefined || isNaN(body.quantity)) errors.quantity = 'Số lượng không hợp lệ';
    if (!body.type) errors.type = 'Loại giao dịch (IN/OUT/ADJUST) là bắt buộc';
    return Object.keys(errors).length ? errors : null;
  }
};
