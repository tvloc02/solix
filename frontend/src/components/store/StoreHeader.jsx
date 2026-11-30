import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search, ShoppingBag, Phone, User, LogOut,
  Gift, Package, Wine, Award, Sparkles, Crown, Building2, ChevronDown,
  LayoutDashboard, Shield, Info, FileText
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { productApi } from '../../api/product.api';
import { reportApi } from '../../api/report.api';

const iconMap = {
  Gift,
  Package,
  Wine,
  Award,
  Sparkles,
  Crown
};

const DEFAULT_CATEGORIES = [
  { _id: '1', name: 'Giỏ Quà Tết', slug: 'gio-qua-tet-cao-cap', icon: 'Gift' },
  { _id: '2', name: 'Hộp Quà Tất Niên', slug: 'hop-qua-tat-nien-doanh-nghiep', icon: 'Package' },
  { _id: '3', name: 'Rượu Vang & Trà', slug: 'ruou-vang-tra-thuong-hang', icon: 'Wine' },
  { _id: '4', name: 'Yến Sào & Sức Khỏe', slug: 'yen-sao-dong-trung-ha-thao', icon: 'Award' },
  { _id: '5', name: 'Hạt & Mứt Tết', slug: 'hat-dinh-duong-mut-tet', icon: 'Sparkles' },
  { _id: '6', name: 'Quà Phong Thủy', slug: 'set-qua-phong-thuy-tai-loc', icon: 'Crown' }
];

const StoreHeader = () => {
  const { user, logout, openAuthModal } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [keyword, setKeyword] = useState('');
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [subCatsMap, setSubCatsMap] = useState({});
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  // Thông tin cấu hình thanh Menu
  const [infoItems, setInfoItems] = useState([]);
  const [selectedInfo, setSelectedInfo] = useState(null);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);

  const isStaffOrAdmin = user && ['admin', 'manager', 'staff'].includes(user.role);
  const adminUrl = user?.role === 'admin' ? '/admin' : user?.role === 'manager' ? '/manager' : '/staff';

  useEffect(() => {
    // Tải cấu hình các mục thông tin trên Menu
    reportApi.getSettings()
      .then(res => {
        if (res.data?.menuInfoItems) {
          const active = res.data.menuInfoItems
            .filter(item => item.isActive !== false)
            .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
          setInfoItems(active);
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    productApi.getCategories()
      .then(res => {
        if (res.data && Array.isArray(res.data) && res.data.length > 0) {
          const parents = res.data.filter(c => !c.parentId && c.isMenuItem !== false);
          const map = {};
          res.data.filter(c => Boolean(c.parentId)).forEach(sub => {
            const pId = sub.parentId?._id || sub.parentId;
            if (!map[pId]) map[pId] = [];
            map[pId].push(sub);
          });
          setSubCatsMap(map);
          if (parents.length > 0) {
            setCategories(parents);
          }
        }
      })
      .catch(console.error);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (keyword.trim()) {
      navigate(`/products?search=${encodeURIComponent(keyword.trim())}`);
    } else {
      navigate('/products');
    }
  };

  return (
    <header className="site-header-wrapper">
      {/* ============================================================
          TOP MAIN HEADER BAR (Logo | Search | Hotline, Cart, Auth)
          ============================================================ */}
      <div className="header-top-bar">
        <div className="header-container">
          {/* BÊN TRÁI: Logo Thương Hiệu Quà Tặng */}
          <Link to="/" className="brand-logo">
            <div className="brand-logo-badge">
              <Gift className="w-5 h-5 text-[#731328]" />
            </div>
            <div className="brand-text-block">
              <span className="brand-title">SOLIX GIFTS</span>
              <span className="brand-tagline">Quà Tặng Thượng Hạng</span>
            </div>
          </Link>

          {/* Ở GIỮA: Thanh Tìm Kiếm */}
          <form onSubmit={handleSearch} className="header-search-form">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm kiếm giỏ quà Tết, hộp quà tất niên, rượu vang, yến sào..."
              className="search-input"
            />
            <button type="submit" className="search-submit-btn" title="Tìm kiếm">
              <Search className="w-4 h-4" />
              <span className="hidden md:inline">Tìm kiếm</span>
            </button>
          </form>

          {/* BÊN PHẢI: Hotline, Giỏ Hàng, Tài khoản / Đăng Nhập (NẰM NGANG 1 DÒNG) */}
          <div className="header-right-actions" style={{ display: 'flex', alignItems: 'center', gap: '16px', flexShrink: 0 }}>
            {/* Hotline 24/7 */}
            <a href="tel:1900888999" className="header-hotline-btn" style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none', color: '#FDEFD6', flexShrink: 0 }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: 'rgba(253, 239, 214, 0.15)',
                border: '1px solid rgba(253, 239, 214, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FDEFD6',
                flexShrink: 0
              }}>
                <Phone className="w-4 h-4" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }} className="hidden lg:flex">
                <span style={{ fontSize: '9.5px', textTransform: 'uppercase', letterSpacing: '0.5px', opacity: 0.8, lineHeight: 1.1 }}>Hotline 24/7</span>
                <span style={{ fontSize: '13px', fontWeight: 800, color: '#FDEFD6', lineHeight: 1.2 }}>1900 888 999</span>
              </div>
            </a>

            {/* Giỏ Hàng */}
            <Link to="/cart" className="header-cart-btn" style={{ flexShrink: 0 }}>
              <div className="relative flex items-center">
                <ShoppingBag className="w-4 h-4" />
                {totalItems > 0 && (
                  <span className="cart-badge-count">{totalItems}</span>
                )}
              </div>
              <span className="cart-btn-label">Giỏ hàng</span>
            </Link>

            {/* Đăng Nhập / Dropdown Avatar Người Dùng */}
            {user ? (
              <div className="relative" ref={userMenuRef} style={{ flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'rgba(253, 239, 214, 0.15)',
                    border: '1px solid rgba(253, 239, 214, 0.35)',
                    borderRadius: '9999px',
                    padding: '4px 12px 4px 5px',
                    color: '#FDEFD6',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    outline: 'none'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(253, 239, 214, 0.25)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(253, 239, 214, 0.15)'}
                >
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      background: '#FDEFD6',
                      color: '#731328',
                      fontWeight: 800,
                      fontSize: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                  )}
                  <span style={{ fontSize: '13px', fontWeight: 700, maxWidth: '130px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user.name}
                  </span>
                  <ChevronDown size={13} style={{ opacity: 0.8 }} />
                </button>

                {/* Floating Avatar Dropdown Menu (ĐỒNG BỘ MÀU VANG ĐỎ & KEM THEO TRANG BÁN HÀNG) */}
                {isUserMenuOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 8px)',
                      right: 0,
                      width: '240px',
                      background: '#FFFFFF',
                      borderRadius: '14px',
                      boxShadow: '0 12px 35px rgba(115, 19, 40, 0.22)',
                      border: '1.5px solid #F3DCB7',
                      padding: '8px',
                      zIndex: 99999,
                      animation: 'fadeIn 0.15s ease-out'
                    }}
                  >
                    {/* Header: User Info */}
                    <div style={{ padding: '10px 12px', borderBottom: '1px solid #F5E8D3' }}>
                      <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#2A1016', lineHeight: '1.3' }}>
                        {user.name}
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#6B4E54', marginTop: '2px', wordBreak: 'break-all' }}>
                        {user.email || 'locvt@solixgifts.vn'}
                      </div>
                      <div style={{ marginTop: '8px' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '3px 10px',
                          borderRadius: '12px',
                          fontSize: '11px',
                          fontWeight: 700,
                          background: '#FDEFD6',
                          color: '#731328',
                          border: '1px solid #E6CA9E'
                        }}>
                          ★ {user.role === 'admin' ? 'Quản trị viên (Admin)' : user.role === 'manager' ? 'Quản lý cửa hàng' : user.role === 'staff' ? 'Nhân viên hỗ trợ' : 'Khách hàng'}
                        </span>
                      </div>
                    </div>

                    {/* Links */}
                    <div style={{ padding: '6px 0' }}>
                      {/* NÚT TRANG QUẢN TRỊ CÙNG TÔNG MÀU ĐỎ RƯỢU VANG & VÀNG KEM */}
                      {isStaffOrAdmin && (
                        <Link
                          to={adminUrl}
                          onClick={() => setIsUserMenuOpen(false)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            padding: '10px 12px',
                            borderRadius: '10px',
                            fontSize: '13px',
                            fontWeight: 800,
                            color: '#FDEFD6',
                            background: 'linear-gradient(135deg, #731328 0%, #8C1A33 100%)',
                            textDecoration: 'none',
                            marginBottom: '6px',
                            border: '1px solid #580E1E',
                            boxShadow: '0 2px 8px rgba(115, 19, 40, 0.25)',
                            transition: 'all 0.2s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'linear-gradient(135deg, #8C1A33 0%, #9B223B 100%)';
                            e.currentTarget.style.transform = 'translateY(-1px)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'linear-gradient(135deg, #731328 0%, #8C1A33 100%)';
                            e.currentTarget.style.transform = 'translateY(0)';
                          }}
                        >
                          <Building2 size={16} color="#FFD166" />
                          <span>Trang Quản Trị</span>
                        </Link>
                      )}

                      <Link
                        to="/profile"
                        onClick={() => setIsUserMenuOpen(false)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 600,
                          color: '#2A1016',
                          textDecoration: 'none',
                          transition: 'all 0.15s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#FFF9ED';
                          e.currentTarget.style.color = '#731328';
                          e.currentTarget.style.paddingLeft = '16px';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.color = '#2A1016';
                          e.currentTarget.style.paddingLeft = '12px';
                        }}
                      >
                        <User size={15} color="#731328" />
                        <span>Thông tin tài khoản</span>
                      </Link>

                      <Link
                        to="/orders/history"
                        onClick={() => setIsUserMenuOpen(false)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 600,
                          color: '#2A1016',
                          textDecoration: 'none',
                          transition: 'all 0.15s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#FFF9ED';
                          e.currentTarget.style.color = '#731328';
                          e.currentTarget.style.paddingLeft = '16px';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.color = '#2A1016';
                          e.currentTarget.style.paddingLeft = '12px';
                        }}
                      >
                        <ShoppingBag size={15} color="#731328" />
                        <span>Đơn hàng của tôi</span>
                      </Link>
                    </div>

                    {/* Logout */}
                    <div style={{ borderTop: '1px solid #F5E8D3', paddingTop: '4px', marginTop: '2px' }}>
                      <button
                        type="button"
                        onClick={() => { setIsUserMenuOpen(false); logout(); }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 700,
                          color: '#731328',
                          background: 'transparent',
                          border: 'none',
                          cursor: 'pointer',
                          textAlign: 'left',
                          transition: 'all 0.15s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(115, 19, 40, 0.08)';
                          e.currentTarget.style.paddingLeft = '16px';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.paddingLeft = '12px';
                        }}
                      >
                        <LogOut size={15} color="#731328" />
                        <span>Đăng xuất</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="header-auth-links">
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="auth-btn-login"
                >
                  Đăng nhập
                </button>
                <span className="auth-divider">/</span>
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="auth-btn-register"
                >
                  Đăng ký
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============================================================
          BOTTOM MENU BAR: Danh mục quà tặng (DÙNG ICON - KHÔNG DÙNG EMOJI)
          ĐỒNG BỘ TRỰC TIẾP VỚI TRANG QUẢN LÝ
          ============================================================ */}
      <nav className="header-bottom-menu-bar">
        <div className="header-container menu-items-container">
          <Link
            to="/"
            className={`nav-menu-link ${location.pathname === '/' ? 'active' : ''}`}
          >
            Trang chủ
          </Link>
          <Link
            to="/products"
            className={`nav-menu-link ${location.pathname === '/products' && !location.search ? 'active' : ''}`}
          >
            Tất cả quà tặng
          </Link>

          {/* Các mục danh mục chính & tiểu mục con động */}
          {categories.map((cat) => {
            const Icon = iconMap[cat.icon] || Gift;
            const subItems = subCatsMap[cat._id] || [];
            const hasSubs = subItems.length > 0;
            const isCatActive = location.search.includes(cat.slug);

            return (
              <div key={cat._id || cat.slug} className="menu-item-dropdown-wrapper">
                <Link
                  to={`/products?category=${cat.slug}`}
                  className={`nav-menu-link inline-flex items-center gap-1.5 ${isCatActive ? 'active' : ''}`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{cat.name}</span>
                  {hasSubs && <ChevronDown className="w-3 h-3 opacity-60" />}
                </Link>

                {/* Tiểu mục dropdown menu */}
                {hasSubs && (
                  <div className="menu-subcategories-dropdown">
                    {subItems.map((sub) => (
                      <Link
                        key={sub._id || sub.slug}
                        to={`/products?category=${sub.slug}`}
                        className="menu-sub-link"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#731328]"></span>
                        <span>{sub.name}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Mục "Thông tin" thay thế cho "Đơn của tôi" theo yêu cầu */}
          <div className="menu-item-dropdown-wrapper">
            <button
              type="button"
              className="nav-menu-link inline-flex items-center gap-1.5"
              style={{ background: 'none', border: 'none', cursor: 'pointer', font: 'inherit' }}
            >
              <Info className="w-4 h-4" />
              <span>Thông tin</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {/* Tiểu mục dropdown menu thông tin cấu hình */}
            <div className="menu-subcategories-dropdown" style={{ minWidth: '320px', right: 0, left: 'auto' }}>
              {(infoItems.length > 0 ? infoItems : [
                {
                  title: 'Về Chúng Tôi (Giới Thiệu Solix Gifts)',
                  summary: 'Hành trình kiến tạo giá trị quà biếu thượng hạng',
                  content: 'Solix Gifts là thương hiệu quà tặng cao cấp chuyên cung cấp giỏ quà Tết, hộp quà tất niên sơn mài và set quà phong thủy tinh tế. Chúng tôi cam kết 100% nguyên liệu thượng hạng, thiết kế trang nhã và dịch vụ giao hàng chu đáo.',
                  badge: 'Giới thiệu'
                },
                {
                  title: 'Chính Sách Giao Hàng & Bảo Đảm',
                  summary: 'Giao hỏa tốc 2 giờ, cam kết nguyên vẹn 100%',
                  content: 'Solix Gifts hỗ trợ giao hàng hỏa tốc trong 2 giờ tại Hà Nội & TP.HCM, và 1-3 ngày toàn quốc. Mọi set quà đều được đóng thùng xốp chống sốc, bọc màng bảo vệ và cam kết đổi mới ngay nếu có bất kỳ hư hại nào.',
                  badge: 'Hỏa tốc 2H'
                },
                {
                  title: 'Quà Tặng Doanh Nghiệp & Chiết Khấu VAT',
                  summary: 'Chiết khấu hấp dẫn lên tới 25%, xuất hóa đơn VAT trong ngày',
                  content: 'Dành riêng cho các cơ quan, doanh nghiệp đặt quà số lượng lớn cho đối tác và nhân viên. Chiết khấu bậc thang từ 10% đến 25%, hỗ trợ in logo doanh nghiệp mạ kim và xuất hóa đơn VAT hợp lệ trong ngày.',
                  badge: 'Chiết khấu 25%'
                },
                {
                  title: 'Cam Kết Chất Lượng 100% Nhập Khẩu',
                  summary: 'Rượu vang, yến sào và hạt dinh dưỡng nguồn gốc minh bạch',
                  content: 'Mọi sản phẩm của Solix Gifts đều có giấy tờ chứng nhận an toàn thực phẩm, tem chống hàng giả và nguồn gốc xuất xứ rõ ràng. Rượu vang nhập khẩu chính ngạch từ các lâu đài danh tiếng thế giới.',
                  badge: '100% Chính hãng'
                },
                {
                  title: 'Liên Hệ & Hotline Tư Vấn 24/7',
                  summary: 'Tư vấn set quà theo ngân sách và yêu cầu riêng',
                  content: 'Đội ngũ tư vấn viên của Solix Gifts luôn túc trực hỗ trợ khách hàng thiết kế giỏ quà riêng theo ngân sách. Hotline tư vấn: 1900 888 999. Showroom: 123 Đại Lộ Khởi Nghiệp, Quận 1, TP. Hồ Chí Minh.',
                  badge: 'Hotline 24/7'
                }
              ]).map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    setSelectedInfo(item);
                    setIsInfoModalOpen(true);
                  }}
                  className="menu-sub-link cursor-pointer"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '10px 14px' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#731328] shrink-0"></span>
                    <span style={{ fontWeight: 600 }}>{item.title}</span>
                  </div>
                  {item.badge && (
                    <span style={{ fontSize: '10px', background: '#FDEFD6', color: '#731328', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', border: '1px solid #E8D2B4', whiteSpace: 'nowrap' }}>
                      {item.badge}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </nav>

      {/* Modal hiển thị chi tiết bài viết Thông Tin */}
      {isInfoModalOpen && selectedInfo && (
        <div className="solix-modal-backdrop" onClick={() => setIsInfoModalOpen(false)}>
          <div className="solix-modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
            <div className="solix-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '38px', height: '38px', borderRadius: '12px', background: '#FDEFD6', color: '#731328', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Info size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#731328', margin: 0 }}>
                    {selectedInfo.title}
                  </h3>
                  {selectedInfo.badge && (
                    <span style={{ fontSize: '11px', color: '#D97706', fontWeight: 700 }}>
                      Huy hiệu: {selectedInfo.badge}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsInfoModalOpen(false)}
                style={{ background: 'none', border: 'none', fontSize: '20px', color: '#8C5963', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <div className="solix-modal-body">
              {selectedInfo.summary && (
                <div style={{
                  padding: '12px 16px',
                  borderRadius: '12px',
                  background: '#FFF9ED',
                  border: '1px solid #F3DCB7',
                  color: '#731328',
                  fontSize: '13px',
                  fontWeight: 700,
                  marginBottom: '16px'
                }}>
                  {selectedInfo.summary}
                </div>
              )}
              <div style={{ fontSize: '14px', color: '#4A2028', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
                {selectedInfo.content || 'Nội dung chi tiết đang được cập nhật.'}
              </div>
            </div>

            <div className="solix-modal-footer">
              <button
                type="button"
                onClick={() => setIsInfoModalOpen(false)}
                className="solix-btn-primary"
                style={{ padding: '9px 24px', fontSize: '13px' }}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default StoreHeader;
