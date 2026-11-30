import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Gift, Package, Star, ShoppingBag, Tag,
  Sparkles, CheckCircle2, SlidersHorizontal, Search, Truck, Wine
} from 'lucide-react';
import { productApi } from '../../api/product.api';
import { reportApi } from '../../api/report.api';
import { formatCurrency } from '../../utils/formatCurrency';
import { useCart } from '../../hooks/useCart';
import Loading from '../../components/common/Loading';
import ProductCard from '../../components/store/ProductCard';

const HomePage = () => {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [activeCategory, setActiveCategory] = useState(null);
  const [searchFilter, setSearchFilter] = useState('');
  const [sortBy, setSortBy] = useState('popular');
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCart();
  const [addedItemName, setAddedItemName] = useState(null);
  const [heroBanner, setHeroBanner] = useState({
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
  });

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [catRes, prodRes, settingsRes] = await Promise.all([
          productApi.getCategories(),
          productApi.getAll({
            limit: 50,
            category: activeCategory || undefined,
            sort: sortBy
          }),
          reportApi.getSettings().catch(() => null)
        ]);
        setCategories(catRes.data || []);
        setProducts(prodRes.data?.items || []);
        if (settingsRes?.data?.heroBanner) {
          setHeroBanner(prev => ({ ...prev, ...settingsRes.data.heroBanner }));
        }
      } catch (err) {
        console.error('Error loading homepage:', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [activeCategory, sortBy]);

  const fontClassMap = {
    'plus-jakarta': 'font-plus-jakarta',
    'playfair': 'font-playfair',
    'cormorant': 'font-cormorant',
    'vietnam-pro': 'font-vietnam-pro',
    'montserrat': 'font-montserrat',
    'outfit': 'font-outfit'
  };
  const activeFontClass = fontClassMap[heroBanner.fontFamily] || 'font-plus-jakarta';

  const handleQuickAdd = (product, e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, 1);
    setAddedItemName(product.name);
    setTimeout(() => setAddedItemName(null), 2500);
  };

  const filteredProducts = products.filter(p => {
    if (!searchFilter.trim()) return true;
    return (
      p.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      p.description?.toLowerCase().includes(searchFilter.toLowerCase())
    );
  });

  return (
    <div className="homepage-content-wrapper">
      {/* Toast Notification khi thêm giỏ quà */}
      {addedItemName && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#731328] text-[#FDEFD6] px-5 py-3 rounded-full shadow-2xl flex items-center gap-2 text-sm font-semibold border border-[#F3DCB7] animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-[#FDEFD6]" />
          <span>Đã thêm <strong>{addedItemName}</strong> vào giỏ hàng!</span>
        </div>
      )}

      {/* ============================================================
          TOP HERO GIFT PROMO BANNER (#FDEFD6 & #731328)
          ============================================================ */}
      <section className="food-hero-banner">
        <div className="store-container-inner">
          <div className="banner-grid-layout">
            {/* Banner Left Info */}
            <div className="banner-text-side">
              <div className="banner-badge-capsule">
                <Sparkles className="w-4 h-4 text-[#731328]" />
                <span>{heroBanner.badgeText || 'BỘ SƯU TẬP QUÀ BIẾU & QUÀ TẾT 2026'}</span>
              </div>
              <h1 className={`banner-main-heading ${activeFontClass}`}>
                {heroBanner.headlinePart1 || 'Tuyệt Tác Quà Biếu'} <br />
                <span className="heading-highlight">{heroBanner.headlinePart2 || 'Trao Trọn Thành Ý'}</span>
              </h1>
              <p className="banner-description">
                {heroBanner.description || 'Đa dạng giỏ quà Tết cao cấp, hộp quà tất niên doanh nghiệp, rượu vang nhập khẩu và yến sào Khánh Hòa. Đóng gói hộp gấm sang trọng, xuất hóa đơn VAT và giao quà tận nơi đúng hẹn.'}
              </p>

              <div className="banner-promo-codes">
                {heroBanner.promoCode1 && (
                  <div className="promo-tag-pill">
                    <Tag className="w-4 h-4 text-[#731328]" />
                    <span>{heroBanner.promoCode1}</span>
                  </div>
                )}
                {heroBanner.promoCode2 && (
                  <div className="promo-tag-pill">
                    <Truck className="w-4 h-4 text-[#731328]" />
                    <span>{heroBanner.promoCode2}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Banner Right Image Showcase - NO WHITE BORDER */}
            <div className="banner-visual-side">
              <div className="hero-food-card-feature" style={{
                borderRadius: '24px',
                overflow: 'hidden',
                border: '1px solid rgba(115, 19, 40, 0.15)',
                boxShadow: '0 20px 45px -10px rgba(115, 19, 40, 0.28)',
                position: 'relative',
                background: 'transparent'
              }}>
                <img
                  src={heroBanner.imageUrl || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80'}
                  alt={heroBanner.badgeTitle || 'Giỏ quà tết thượng hạng'}
                  className="hero-feature-img"
                  style={{ width: '100%', height: '360px', objectFit: 'cover', display: 'block' }}
                />
                <div className="hero-feature-badge">
                  <span className="badge-title">{heroBanner.badgeTitle || 'Set Quà Tết Hoàng Gia'}</span>
                  <span className="badge-price">{heroBanner.badgePrice || '1.250.000 ₫'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          DANH SÁCH QUÀ CÁP, HỘP QUÀ TẾT & BỘ LỌC
          ============================================================ */}
      <section className="main-products-section">
        <div className="store-container-inner">
          {/* Section Header */}
          <div className="section-title-bar">
            <div>
              <div className="title-tag-line">
                <Gift className="w-4 h-4 text-[#731328]" />
                <span>Danh Mục Quà Tặng</span>
              </div>
              <h2 className="section-heading-text">Danh Sách Quà Cáp & Hộp Quà Biếu</h2>
              <p className="section-subtext">
                Lựa chọn hoàn hảo cho đối tác, khách hàng, nhân viên và gia đình dịp lễ Tết, tất niên
              </p>
            </div>

            {/* Controls: Search in list & Sort */}
            <div className="filter-controls-group">
              <div className="search-filter-box">
                <Search className="w-4 h-4 text-[#731328]" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Lọc theo tên hộp quà, giỏ quà..."
                  className="search-filter-input"
                />
              </div>

              <div className="sort-select-box">
                <SlidersHorizontal className="w-4 h-4 text-[#731328]" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="sort-select"
                >
                  <option value="popular">Bán chạy nhất</option>
                  <option value="price-asc">Giá: Thấp đến Cao</option>
                  <option value="price-desc">Giá: Cao đến Thấp</option>
                  <option value="rating">Đánh giá cao nhất</option>
                </select>
              </div>
            </div>
          </div>

          {/* Category Filter Pills (SỬ DỤNG ICON - KHÔNG DÙNG EMOJI) */}
          <div className="category-filter-pills-bar">
            <button
              onClick={() => setActiveCategory(null)}
              className={`cat-tab-btn inline-flex items-center gap-1.5 ${activeCategory === null ? 'active' : ''}`}
            >
              <Gift className="w-3.5 h-3.5" />
              <span>Tất cả hộp quà ({products.length})</span>
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                onClick={() => setActiveCategory(cat._id)}
                className={`cat-tab-btn inline-flex items-center gap-1.5 ${activeCategory === cat._id ? 'active' : ''}`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>{cat.name}</span>
              </button>
            ))}
          </div>

          {/* Products Grid */}
          {loading ? (
            <Loading text="Đang chuẩn bị bộ sưu tập quà tặng..." />
          ) : filteredProducts.length === 0 ? (
            <div className="empty-products-box">
              <p>Không tìm thấy set quà tặng nào phù hợp với bộ lọc hiện tại.</p>
              <button
                onClick={() => { setActiveCategory(null); setSearchFilter(''); }}
                className="btn-reset-filters inline-flex items-center gap-1.5"
              >
                <Gift className="w-4 h-4" />
                <span>Xem tất cả quà tặng</span>
              </button>
            </div>
          ) : (
            <div className="products-card-grid">
              {filteredProducts.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default HomePage;
