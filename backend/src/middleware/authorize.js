const { errorResponse } = require('../utils/response');

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 'Chưa xác thực danh tính.', 401);
    }

    if (!roles.includes(req.user.role)) {
      return errorResponse(
        res,
        `Quyền truy cập bị từ chối. Bạn cần vai trò: ${roles.join(' hoặc ')}`,
        403
      );
    }

    next();
  };
};

module.exports = authorize;
