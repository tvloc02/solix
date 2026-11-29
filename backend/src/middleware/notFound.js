const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Không tìm thấy tài nguyên: [${req.method}] ${req.originalUrl}`
  });
};

module.exports = notFound;
