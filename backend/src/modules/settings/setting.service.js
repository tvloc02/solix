const StoreSetting = require('../../models/StoreSetting');

const DEFAULT_MENU_INFO = [
  {
    title: 'Về Chúng Tôi (Giới Thiệu Solix Gifts)',
    slug: 've-chung-toi',
    summary: 'Hành trình kiến tạo giá trị quà biếu thượng hạng Việt Nam',
    content: 'Solix Gifts là thương hiệu quà tặng cao cấp chuyên cung cấp giỏ quà Tết, hộp quà tất niên sơn mài và set quà phong thủy tinh tế. Chúng tôi cam kết 100% nguyên liệu thượng hạng, thiết kế trang nhã và dịch vụ giao hàng chu đáo.',
    badge: 'Giới thiệu',
    isActive: true,
    sortOrder: 1
  },
  {
    title: 'Chính Sách Giao Hàng & Bảo Đảm',
    slug: 'chinh-sach-giao-hang',
    summary: 'Giao hỏa tốc 2 giờ, cam kết nguyên vẹn 100%',
    content: 'Solix Gifts hỗ trợ giao hàng hỏa tốc trong 2 giờ tại Hà Nội & TP.HCM, và 1-3 ngày toàn quốc. Mọi set quà đều được đóng thùng xốp chống sốc, bọc màng bảo vệ và cam kết đổi mới ngay nếu có bất kỳ hư hại nào.',
    badge: 'Hỏa tốc 2H',
    isActive: true,
    sortOrder: 2
  },
  {
    title: 'Quà Tặng Doanh Nghiệp & Chiết Khấu VAT',
    slug: 'qua-doanh-nghiep',
    summary: 'Chiết khấu hấp dẫn lên tới 25%, xuất hóa đơn VAT trong ngày',
    content: 'Dành riêng cho các cơ quan, doanh nghiệp đặt quà số lượng lớn cho đối tác và nhân viên. Chiết khấu bậc thang từ 10% đến 25%, hỗ trợ in logo doanh nghiệp mạ kim và xuất hóa đơn VAT hợp lệ trong ngày.',
    badge: 'Chiết khấu 25%',
    isActive: true,
    sortOrder: 3
  },
  {
    title: 'Cam Kết Chất Lượng 100% Nhập Khẩu',
    slug: 'cam-ket-chat-luong',
    summary: 'Rượu vang, yến sào và hạt dinh dưỡng nguồn gốc minh bạch',
    content: 'Mọi sản phẩm của Solix Gifts đều có giấy tờ chứng nhận an toàn thực phẩm, tem chống hàng giả và nguồn gốc xuất xứ rõ ràng. Rượu vang nhập khẩu chính ngạch từ các lâu đài danh tiếng thế giới.',
    badge: '100% Chính hãng',
    isActive: true,
    sortOrder: 4
  },
  {
    title: 'Liên Hệ & Hotline Tư Vấn 24/7',
    slug: 'lien-he',
    summary: 'Tư vấn set quà theo ngân sách và yêu cầu riêng',
    content: 'Đội ngũ tư vấn viên của Solix Gifts luôn túc trực hỗ trợ khách hàng thiết kế giỏ quà riêng theo ngân sách. Hotline tư vấn: 1900 888 999. Showroom tiếp đón: 123 Đại Lộ Khởi Nghiệp, Quận 1, TP. Hồ Chí Minh.',
    badge: 'Hotline 24/7',
    isActive: true,
    sortOrder: 5
  }
];

const DEFAULT_HERO_BANNER = {
  badgeText: 'BỘ SƯU TẬP QUÀ BIẾU & QUÀ TẾT 2026',
  headlinePart1: 'Tuyệt Tác Quà Biếu',
  headlinePart2: 'Trao Trọn Thành Ý',
  description: 'Đa dạng giỏ quà Tết cao cấp, hộp quà tất niên doanh nghiệp, rượu vang nhập khẩu và yến sào Khánh Hòa. Đóng gói hộp gấm sang trọng, xuất hóa đơn VAT và giao quà tận nơi đúng hẹn.',
  promoCode1: 'Mã: TET2026 (Chiết khấu 10% doanh nghiệp)',
  promoCode2: 'Mã: FREESHIP (Giao hàng toàn quốc)',
  imageUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80',
  badgeTitle: 'Set Quà Tết Hoàng Gia',
  badgePrice: '1.250.000 ₫',
  fontFamily: 'plus-jakarta'
};

const DEFAULT_FOOTER_INFO = {
  brandSummary: 'Thương hiệu quà tặng thượng hạng chuyên cung cấp giỏ quà Tết cao cấp, hộp quà tất niên doanh nghiệp, rượu vang nhập khẩu và set quà phong thủy mang lời chúc thịnh vượng.',
  businessLicense: 'GPKD số: 0109888999 do Sở Kế hoạch & Đầu tư TP.HCM cấp ngày 15/01/2020',
  copyrightText: '© 2026 SOLIX GIFTS. Tuyệt Tác Quà Biếu Trao Trọn Thành Ý. Bảo lưu mọi quyền.',
  contactColumns: {
    hotline: '1900 888 999',
    email: 'quatang@solixgifts.vn',
    address: '123 Đại Lộ Khởi Nghiệp, Quận 1, TP. Hồ Chí Minh',
    workHours: 'Phục vụ đặt quà: 08:00 - 23:00 hàng ngày'
  },
  policyLinks: [
    { title: 'Chính sách đổi trả quà tặng trong 48 giờ', url: '/info/chinh-sach-giao-hang', isActive: true },
    { title: 'Chính sách bảo mật thông tin khách hàng', url: '/info/chinh-sach-bao-mat', isActive: true },
    { title: 'Quy chế giao hàng & kiểm tra hàng tận nơi', url: '/info/chinh-sach-giao-hang', isActive: true },
    { title: 'Hợp đồng & chiết khấu đại lý doanh nghiệp', url: '/info/qua-doanh-nghiep', isActive: true }
  ],
  supportLinks: [
    { title: 'Hướng dẫn thanh toán chuyển khoản VietQR Pro', url: '/info/huong-dan-thanh-toan', isActive: true },
    { title: 'Theo dõi tình trạng đơn quà & vận chuyển', url: '/orders/history', isActive: true },
    { title: 'Yêu cầu xuất hóa đơn điện tử VAT', url: '/info/qua-doanh-nghiep', isActive: true },
    { title: 'Hỗ trợ tư vấn set quà theo ngân sách', url: '/info/lien-he', isActive: true }
  ]
};

module.exports = {
  getSettings: async () => {
    let settings = await StoreSetting.findOne();
    if (!settings) {
      settings = await StoreSetting.create({
        heroBanner: DEFAULT_HERO_BANNER,
        menuInfoItems: DEFAULT_MENU_INFO,
        footerInfo: DEFAULT_FOOTER_INFO
      });
    } else {
      let needsSave = false;
      if (!settings.heroBanner || !settings.heroBanner.headlinePart1) {
        settings.heroBanner = { ...DEFAULT_HERO_BANNER, ...(settings.heroBanner || {}) };
        needsSave = true;
      }
      if (!settings.menuInfoItems || settings.menuInfoItems.length === 0) {
        settings.menuInfoItems = DEFAULT_MENU_INFO;
        needsSave = true;
      }
      if (!settings.footerInfo || !settings.footerInfo.contactColumns || !settings.footerInfo.contactColumns.hotline) {
        settings.footerInfo = { ...DEFAULT_FOOTER_INFO, ...(settings.footerInfo || {}) };
        needsSave = true;
      }
      if (needsSave) {
        await settings.save();
      }
    }
    return settings;
  },

  updateSettings: async (data) => {
    return await StoreSetting.findOneAndUpdate({}, data, { new: true, upsert: true });
  }
};
