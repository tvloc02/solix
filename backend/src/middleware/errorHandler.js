const errorHandler = (err, req, res, next) => {
  console.error('[Error Caught]:', err.stack || err.message);

  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message || 'Lỗi máy chủ nội bộ';

  // Handle Mongoose CastError or Duplicate key
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Định danh dữ liệu không hợp lệ';
  } else if (err.code === 11000) {
    statusCode = 400;
    message = 'Dữ liệu đã tồn tại trong hệ thống (trùng lặp khóa duy nhất)';
  }

  res.status(statusCode).json({
    success: false,
    message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
};

module.exports = errorHandler;
