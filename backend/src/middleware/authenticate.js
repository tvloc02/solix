const jwt = require('jsonwebtoken');
const jwtConfig = require('../config/jwt');
const User = require('../models/User');
const { errorResponse } = require('../utils/response');

const authenticate = async (req, res, next) => {
  try {
    let token = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }

    if (!token) {
      return errorResponse(res, 'Vui lòng đăng nhập để tiếp tục.', 401);
    }

    const decoded = jwt.verify(token, jwtConfig.secret);
    const user = await User.findById(decoded.id).select('-password');

    if (!user || user.status === 'banned') {
      return errorResponse(res, 'Tài khoản không tồn tại hoặc đã bị khóa.', 401);
    }

    req.user = user;
    next();
  } catch (err) {
    return errorResponse(res, 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.', 401);
  }
};

module.exports = authenticate;
