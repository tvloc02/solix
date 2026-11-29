module.exports = {
  validateRegister: (body) => {
    const errors = {};
    if (!body.name || body.name.trim().length < 2) errors.name = 'Họ tên phải có ít nhất 2 ký tự';
    if (!body.email || !/\S+@\S+\.\S+/.test(body.email)) errors.email = 'Email không hợp lệ';
    if (!body.password || body.password.length < 6) errors.password = 'Mật khẩu phải từ 6 ký tự trở lên';
    return Object.keys(errors).length ? errors : null;
  },
  validateLogin: (body) => {
    const errors = {};
    if (!body.email) errors.email = 'Vui lòng nhập email';
    if (!body.password) errors.password = 'Vui lòng nhập mật khẩu';
    return Object.keys(errors).length ? errors : null;
  }
};
