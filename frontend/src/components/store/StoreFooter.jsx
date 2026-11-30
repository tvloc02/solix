import React, { useState, useEffect } from 'react';
import { Gift, Phone, MapPin, Mail, Clock, ShieldCheck, Truck, Award, FileText, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { reportApi } from '../../api/report.api';

const StoreFooter = () => {
  const [footerInfo, setFooterInfo] = useState({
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
      { title: 'Chính sách đổi trả quà tặng trong 48 giờ', url: '/orders/history', isActive: true },
      { title: 'Chính sách bảo mật thông tin khách hàng', url: '/orders/history', isActive: true },
      { title: 'Quy chế giao hàng & kiểm tra hàng tận nơi', url: '/orders/history', isActive: true },
      { title: 'Hợp đồng & chiết khấu đại lý doanh nghiệp', url: '/login', isActive: true }
    ],
    supportLinks: [
      { title: 'Hướng dẫn thanh toán chuyển khoản VietQR Pro', url: '/cart', isActive: true },
      { title: 'Theo dõi tình trạng đơn quà & vận chuyển', url: '/orders/history', isActive: true },
      { title: 'Yêu cầu xuất hóa đơn điện tử VAT', url: '/login', isActive: true },
      { title: 'Hỗ trợ tư vấn set quà theo ngân sách', url: '/products', isActive: true }
    ]
  });

  useEffect(() => {
    reportApi.getSettings()
      .then(res => {
        if (res.data?.footerInfo) {
          setFooterInfo(prev => ({
            ...prev,
            ...res.data.footerInfo,
            contactColumns: {
              ...prev.contactColumns,
              ...(res.data.footerInfo.contactColumns || {})
            }
          }));
        }
      })
      .catch(console.error);
  }, []);

  const contact = footerInfo.contactColumns || {};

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
              <h4 className="prop-title">Hotline {contact.hotline || '1900 888 999'}</h4>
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
              {footerInfo.brandSummary || 'Thương hiệu quà tặng thượng hạng chuyên cung cấp giỏ quà Tết cao cấp, hộp quà tất niên doanh nghiệp, rượu vang nhập khẩu và set quà phong thủy mang lời chúc thịnh vượng.'}
            </p>
            <div className="footer-contact-item">
              <Clock className="w-4 h-4 text-[#FDEFD6] shrink-0" />
              <span>{contact.workHours || 'Phục vụ đặt quà: 08:00 - 23:00 hàng ngày'}</span>
            </div>
          </div>

          {/* Column 2: Liên hệ */}
          <div>
            <h4 className="footer-heading">Thông Tin Liên Hệ</h4>
            <ul className="footer-links-list">
              <li className="footer-contact-row">
                <Phone className="w-4 h-4 text-[#FDEFD6] shrink-0" />
                <span>Hotline tư vấn quà: <strong>{contact.hotline || '1900 888 999'}</strong></span>
              </li>
              <li className="footer-contact-row">
                <Mail className="w-4 h-4 text-[#FDEFD6] shrink-0" />
                <span>{contact.email || 'quatang@solixgifts.vn'}</span>
              </li>
              <li className="footer-contact-row">
                <MapPin className="w-4 h-4 text-[#FDEFD6] shrink-0 mt-0.5" />
                <span>{contact.address || '123 Đại Lộ Khởi Nghiệp, Quận 1, TP. Hồ Chí Minh'}</span>
              </li>
            </ul>
          </div>

          {/* Column 3: Danh mục quà nổi bật */}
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

          {/* Column 4: Hỗ trợ & Khuyến mãi & Chính sách từ Cấu hình Admin */}
          <div>
            <h4 className="footer-heading">Chính Sách & Hỗ Trợ</h4>
            <ul className="footer-links-list">
              <li><span className="footer-promo-pill">Mã TET2026: Giảm 10% doanh nghiệp</span></li>
              {(footerInfo.policyLinks || []).filter(l => l.isActive !== false).map((p, idx) => (
                <li key={idx}>
                  <Link to={p.url || '#'} className="footer-nav-item">
                    {p.title}
                  </Link>
                </li>
              ))}
              {(footerInfo.supportLinks || []).filter(l => l.isActive !== false).slice(0, 2).map((s, idx) => (
                <li key={`s-${idx}`}>
                  <Link to={s.url || '#'} className="footer-nav-item">
                    {s.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Copyright Bar */}
      <div className="footer-copyright-bar">
        <div className="store-container-inner copyright-layout">
          <span>{footerInfo.copyrightText || '© 2026 SOLIX GIFTS. Tuyệt Tác Quà Biếu & Hộp Quà Tết Doanh Nghiệp. Bảo lưu mọi quyền.'}</span>
          <div className="copyright-tags">
            <span>{footerInfo.businessLicense || 'GPKD: 0109888999 do Sở Kế hoạch & Đầu tư cấp ngày 15/01/2020.'}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default StoreFooter;