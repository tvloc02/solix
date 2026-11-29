import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search, ShoppingBag, Phone, User, LogOut,
  Gift, Package, Wine, Award, Sparkles, Crown, Building2, ChevronDown
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { productApi } from '../../api/product.api';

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

  const isStaffOrAdmin = user && ['admin', 'manager', 'staff'].includes(user.role);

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

          {/* BÊN PHẢI: Hotline, Giỏ Hàng, Đăng Nhập / Đăng Ký */}
          <div className="header-right-actions">
            {/* Hotline 24/7 */}
            <a href="tel:1900888999" className="header-hotline-btn">
              <div className="hotline-icon-wrap">
                <Phone className="w-4 h-4" />
              </div>
              <div className="hotline-text">
                <span className="hotline-label">Hotline 24/7</span>
                <span className="hotline-number">1900 888 999</span>
              </div>
            </a>

            {/* Giỏ Hàng */}
            <Link to="/cart" className="header-cart-btn">
              <div className="relative flex items-center">
                <ShoppingBag className="w-5 h-5" />
                {totalItems > 0 && (
                  <span className="cart-badge-count">{totalItems}</span>
                )}
              </div>
              <span className="cart-btn-label">Giỏ hàng</span>
            </Link>

            {/* Đăng Nhập / Đăng Ký (Chữ không dùng icon theo yêu cầu) */}
            {user ? (
              <div className="header-auth-user">
                <Link to="/profile" className="auth-user-name">
                  <User className="w-4 h-4 inline mr-1" />
                  <span>{user.name}</span>
                </Link>
                <button
                  onClick={logout}
                  title="Đăng xuất"
                  className="auth-logout-btn"
                >
                  <LogOut className="w-4 h-4" />
                </button>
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
                    <div className="px-3 py-1.5 text-[10.5px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 mb-1">
                      Tiểu mục: {cat.name}
                    </div>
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

          <Link
            to="/orders/history"
            className={`nav-menu-link ${location.pathname.startsWith('/orders') ? 'active' : ''}`}
          >
            Đơn của tôi
          </Link>

          {isStaffOrAdmin && (
            <Link
              to={user.role === 'admin' ? '/admin' : user.role === 'manager' ? '/manager' : '/staff'}
              className="nav-menu-link admin-nav-link inline-flex items-center gap-1.5"
            >
              <Building2 className="w-4 h-4" />
              <span>Trang Quản Trị</span>
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
};

export default StoreHeader;
