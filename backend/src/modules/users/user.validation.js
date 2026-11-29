module.exports = {
  validateUserCreate: (body) => {
    const errors = {};
    if (!body.name) errors.name = 'Vui lòng nhập tên người dùng';
    if (!body.email) errors.email = 'Vui lòng nhập email';
    if (!body.password) errors.password = 'Vui lòng nhập mật khẩu';
    return Object.keys(errors).length ? errors : null;
  }
};
