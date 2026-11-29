const { errorResponse } = require('../utils/response');

const validate = (schemaFn) => {
  return (req, res, next) => {
    const errors = schemaFn(req.body);
    if (errors && Object.keys(errors).length > 0) {
      return errorResponse(res, 'Dữ liệu không hợp lệ', 422, errors);
    }
    next();
  };
};

module.exports = validate;
