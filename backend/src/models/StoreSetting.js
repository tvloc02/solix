const mongoose = require('mongoose');

const storeSettingSchema = new mongoose.Schema({
  storeName: { type: String, default: 'SOLIX FAST FOOD & DRINKS' },
  hotline: { type: String, default: '1900 888 999' },
  email: { type: String, default: 'contact@solixfood.vn' },
  address: { type: String, default: '123 Đường Công Nghệ, Quận 1, TP. Hồ Chí Minh' },
  openHours: { type: String, default: '08:00 - 23:00 hàng ngày' },
  deliveryFee: { type: Number, default: 15000 },
  freeShippingThreshold: { type: Number, default: 200000 },
  bannerHeadline: { type: String, default: 'Bảo Mật & Chuẩn Vị Đậm Đà Không Còn Phức Tạp' },
  bannerSubline: { type: String, default: 'Giao nhanh siêu tốc 20 phút - Thực đơn gà rán, pizza, trà sữa thượng hạng!' },
  themeConfig: {
    managementTheme: { type: String, default: 'solix-gradient' }, // solix-gradient, indigo-dark, emerald-light, rose-modern
    sidebarLayout: { type: String, default: 'default' }, // default, compact, horizontal
    primaryColor: { type: String, default: '#ec4899' },
    accentColor: { type: String, default: '#3b82f6' }
  }
}, { timestamps: true });

module.exports = mongoose.model('StoreSetting', storeSettingSchema);
