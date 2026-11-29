const Product = require('../../models/Product');
const Order = require('../../models/Order');

module.exports = {
  findFoodByKeyword: async (keyword) => {
    return await Product.find({
      $or: [
        { name: { $regex: keyword, $options: 'i' } },
        { description: { $regex: keyword, $options: 'i' } }
      ]
    }).limit(3);
  },

  checkOrderStatus: async (orderCode) => {
    return await Order.findOne({ orderCode }).select('orderCode orderStatus finalAmount customerInfo items timeline');
  }
};
