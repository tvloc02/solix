import React from 'react';
import { Gift, Phone, MapPin, Mail, Clock, ShieldCheck, Truck, Award, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';

const StoreFooter = () => {
  return (
    <footer className="solix-site-footer">
      {/* Top Value Propositions Bar */}
      <div className="footer-value-props-bar">
        <div className="store-container-inner props-grid">
          <div className="prop-item">
            <div className="prop-icon-box">
              <Truck className="w-5 h-5 text-[#731328]" />
            </div>
            <div>
              <h4 className="prop-title">Giao Quà Tận Nơi Toàn Quốc</h4>
              <p className="prop-desc">Đóng gói chống va đập, trao tận tay người nhận</p>
            </div>
          </div>

          <div className="prop-item">
            <div className="prop-icon-box">
              <Award className="w-5 h-5 text-[#731328]" />
            </div>
            <div>
              <h4 className="prop-title">100% Chính Hãng Nhập Khẩu</h4>
              <p className="prop-desc">Rượu vang, yến sào và hạt dinh dưỡng cao cấp</p>
            </div>
          </div>

          <div className="prop-item">
            <div className="prop-icon-box">
              <FileText className="w-5 h-5 text-[#731328]" />
            </div>
            <div>
              <h4 className="prop-title">Xuất Hóa Đơn VAT Doanh Nghiệp</h4>
              <p className="prop-desc">Chiết khấu cao cho đơn hàng tất niên công ty</p>
            </div>
          </div>

          <div className="prop-item">
            <div className="prop-icon-box">
              <Phone className="w-5 h-5 text-[#731328]" />
            </div>
            <div>
              <h4 className="prop-title">Hotline 1900 888 999</h4>
              <p className="prop-desc">Tư vấn set quà theo ngân sách 08:00 - 23:00</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="footer-main-content">
        <div className="store-container-inner footer-columns-grid">
          {/* Column 1: Brand Info */}
          <div className="footer-brand-column">
            <div className="footer-brand-header">
              <div className="footer-logo-badge">
                <Gift className="w-5 h-5 text-[#731328]" />
              </div>
              <span className="footer-brand-name">SOLIX GIFTS</span>
            </div>
            <p className="footer-brand-summary">
              Thương hiệu quà tặng thượng hạng chuyên cung cấp giỏ quà Tết cao cấp, hộp quà tất niên doanh nghiệp, rượu vang nhập khẩu và set quà phong thủy mang lời chúc thịnh vượng.
            </p>
            <div className="footer-contact-item">
              <Clock className="w-4 h-4 text-[#FDEFD6] shrink-0" />
              <span>Phục vụ đặt quà: 08:00 - 23:00 hàng ngày</span>
            </div>
          </div>

          {/* Column 2: Liên hệ */}
          <div>
            <h4 className="footer-heading">Thông Tin Liên Hệ</h4>
            <ul className="footer-links-list">
              <li className="footer-contact-row">
                <Phone className="w-4 h-4 text-[#FDEFD6] shrink-0" />
                <span>Hotline tư vấn quà: <strong>1900 888 999</strong></span>
              </li>
              <li className="footer-contact-row">
                <Mail className="w-4 h-4 text-[#FDEFD6] shrink-0" />
                <span>quatang@solixgifts.vn</span>
              </li>
              <li className="footer-contact-row">
                <MapPin className="w-4 h-4 text-[#FDEFD6] shrink-0 mt-0.5" />
                <span>123 Đại Lộ Khởi Nghiệp, Quận 1, TP. Hồ Chí Minh</span>
              </li>
            </ul>
          </div>

          {/* Column 3: Danh mục quà nổi bật (KHÔNG DÙNG EMOJI) */}
          <div>
            <h4 className="footer-heading">Bộ Sưu Tập Nổi Bật</h4>
            <ul className="footer-links-list">
              <li><Link to="/products?category=gio-qua-tet-cao-cap" className="footer-nav-item">Giỏ Quà Tết Cao Cấp</Link></li>
              <li><Link to="/products?category=hop-qua-tat-nien-doanh-nghiep" className="footer-nav-item">Hộp Quà Tất Niên Doanh Nghiệp</Link></li>
              <li><Link to="/products?category=ruou-vang-tra-thuong-hang" className="footer-nav-item">Rượu Vang & Trà Thượng Hạng</Link></li>
              <li><Link to="/products?category=yen-sao-dong-trung-ha-thao" className="footer-nav-item">Yến Sào & Sức Khỏe</Link></li>
              <li><Link to="/products?category=hat-dinh-duong-mut-tet" className="footer-nav-item">Hạt Dinh Dưỡng & Mứt Tết</Link></li>
            </ul>
          </div>

          {/* Column 4: Hỗ trợ & Khuyến mãi */}
          <div>
            <h4 className="footer-heading">Chính Sách & Ưu Đãi</h4>
            <ul className="footer-links-list">
              <li><span className="footer-promo-pill">Mã TET2026: Giảm 10% doanh nghiệp</span></li>
              <li><span className="footer-promo-pill">Mã FREESHIP: Đơn từ 1.000.000đ</span></li>
              <li><Link to="/orders/history" className="footer-nav-item">Theo dõi tình trạng đơn quà</Link></li>
              <li><Link to="/login" className="footer-nav-item">Hợp đồng & chiết khấu đại lý</Link></li>
              <li><span className="text-xs text-[#FDEFD6]/80">Thanh toán khi nhận hàng (COD) hoặc Chuyển khoản</span></li>
            </ul>
          </div>
        </div>
      </div>

      {/* Copyright Bar */}
      <div className="footer-copyright-bar">
        <div className="store-container-inner copyright-layout">
          <span>© 2026 <strong>SOLIX GIFTS</strong>. Tuyệt Tác Quà Biếu & Hộp Quà Tết Doanh Nghiệp. Bảo lưu mọi quyền.</span>
          <div className="copyright-tags">
            <span>Tone màu: #FDEFD6 (Vàng Kem Sang Trọng) & #731328 (Đỏ Bordeaux Hoàng Gia)</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default StoreFooter;
