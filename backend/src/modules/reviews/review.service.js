const Review = require('../../models/Review');
const Product = require('../../models/Product');

module.exports = {
  getByProduct: async (productId) => {
    return await Review.find({ product: productId })
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 });
  },

  create: async (userId, data) => {
    const review = await Review.create({ ...data, user: userId });
    
    // Recalculate average rating
    const all = await Review.find({ product: data.product });
    const avg = all.reduce((sum, r) => sum + r.rating, 0) / all.length;
    await Product.findByIdAndUpdate(data.product, {
      rating: parseFloat(avg.toFixed(1)),
      reviewsCount: all.length
    });

    return await Review.findById(review._id).populate('user', 'name avatar');
  }
};
