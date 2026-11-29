module.exports = {
  validateProduct: (body) => {
    const errors = {};
    if (!body.name) errors.name = 'Tên món ăn không được để trống';
    if (!body.price || body.price < 0) errors.price = 'Giá tiền không hợp lệ';
    return Object.keys(errors).length ? errors : null;
  }
};
