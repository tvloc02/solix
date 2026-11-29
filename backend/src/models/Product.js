const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, default: '' },
  price: { type: Number, required: true },
  originalPrice: { type: Number, default: 0 },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  images: [{ type: String }],
  tags: [{ type: String }],
  isFeatured: { type: Boolean, default: false },
  isAvailable: { type: Boolean, default: true },
  rating: { type: Number, default: 5 },
  reviewsCount: { type: Number, default: 0 },
  stock: { type: Number, default: 100 },
  preparationTime: { type: String, default: '15-20 phút' }
}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);
