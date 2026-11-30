const mongoose = require('mongoose');

const storeSettingSchema = new mongoose.Schema({
  storeName: { type: String, default: 'SOLIX QUÀ TẶNG THƯỢNG HẠNG' },
  hotline: { type: String, default: '1900 888 999' },
  email: { type: String, default: 'quatang@solixgifts.vn' },
  address: { type: String, default: '123 Đại Lộ Khởi Nghiệp, Quận 1, TP. Hồ Chí Minh' },
  openHours: { type: String, default: '08:00 - 23:00 hàng ngày' },
  deliveryFee: { type: Number, default: 15000 },
  freeShippingThreshold: { type: Number, default: 200000 },
  bannerHeadline: { type: String, default: 'Tuyệt Tác Quà Biếu Trao Trọn Thành Ý' },
  bannerSubline: { type: String, default: 'Bộ sưu tập giỏ quà Tết, hộp quà tất niên doanh nghiệp, rượu vang nhập khẩu và yến sào thượng hạng.' },
  themeConfig: {
    managementTheme: { type: String, default: 'saas-enterprise' },
    sidebarLayout: { type: String, default: 'default' },
    primaryColor: { type: String, default: '#731328' },
    accentColor: { type: String, default: '#8C1A33' }
  },
  // 1. Cấu hình các mục thông tin trên Thanh Menu (Menu Header)
  menuInfoItems: [
    {
      title: { type: String, required: true },
      slug: { type: String, default: '' },
      summary: { type: String, default: '' },
      content: { type: String, default: '' },
      badge: { type: String, default: '' },
      isActive: { type: Boolean, default: true },
      sortOrder: { type: Number, default: 0 }
    }
  ],
  // 2. Cấu hình thông tin Chân trang (Footer)
  footerInfo: {
    brandSummary: {
      type: String,
      default: 'Thương hiệu quà tặng thượng hạng chuyên cung cấp giỏ quà Tết cao cấp, hộp quà tất niên doanh nghiệp, rượu vang nhập khẩu và set quà phong thủy mang lời chúc thịnh vượng.'
    },
    businessLicense: {
      type: String,
      default: 'GPKD số: 0109888999 do Sở Kế hoạch & Đầu tư TP.HCM cấp ngày 15/01/2020'
    },
    copyrightText: {
      type: String,
      default: '© 2026 SOLIX GIFTS. Tuyệt Tác Quà Biếu Trao Trọn Thành Ý. Bảo lưu mọi quyền.'
    },
    contactColumns: {
      hotline: { type: String, default: '1900 888 999' },
      email: { type: String, default: 'quatang@solixgifts.vn' },
      address: { type: String, default: '123 Đại Lộ Khởi Nghiệp, Quận 1, TP. Hồ Chí Minh' },
      workHours: { type: String, default: 'Phục vụ đặt quà: 08:00 - 23:00 hàng ngày' }
    },
    policyLinks: [
      {
        title: { type: String, default: '' },
        url: { type: String, default: '' },
        isActive: { type: Boolean, default: true }
      }
    ],
    supportLinks: [
      {
        title: { type: String, default: '' },
        url: { type: String, default: '' },
        isActive: { type: Boolean, default: true }
      }
    ]
  }
}, { timestamps: true, strict: false });

module.exports = mongoose.model('StoreSetting', storeSettingSchema);
