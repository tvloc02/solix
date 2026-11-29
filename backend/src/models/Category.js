const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, default: '' },
  image: { type: String, default: '' },
  icon: { type: String, default: 'Gift' },
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
  isMenuItem: { type: Boolean, default: true },
  isActive: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 },
  // Cấu hình giao diện hiển thị riêng cho trang danh mục
  layoutConfig: {
    layoutType: { type: String, enum: ['split', 'full-banner'], default: 'split' },
    splitDirection: { type: String, enum: ['left-text', 'right-text'], default: 'left-text' },
    bannerImage: { type: String, default: '' },
    bannerTitle: { type: String, default: '' },
    bannerSubtitle: { type: String, default: '' },
    bannerBadge: { type: String, default: '' },
    promoCode1: { type: String, default: '' },
    promoCode2: { type: String, default: '' },
    featuredProductName: { type: String, default: '' },
    featuredProductPrice: { type: Number, default: 0 },
    featuredProductImage: { type: String, default: '' },
    bannerHeight: { type: String, default: '400px' },
    bannerOverlay: { type: String, default: 'wine-dark' }
  }
}, { timestamps: true });

module.exports = mongoose.model('Category', categorySchema);
