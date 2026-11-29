import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Gift, Package, Star, ShoppingBag, Tag,
  Sparkles, CheckCircle2, SlidersHorizontal, Search, Truck, Wine
} from 'lucide-react';
import { productApi } from '../../api/product.api';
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

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [catRes, prodRes] = await Promise.all([
          productApi.getCategories(),
          productApi.getAll({
            limit: 50,
            category: activeCategory || undefined,
            sort: sortBy
          })
        ]);
        setCategories(catRes.data || []);
        setProducts(prodRes.data?.items || []);
      } catch (err) {
        console.error('Error loading homepage:', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [activeCategory, sortBy]);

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
                <span>Bộ Sưu Tập Quà Tết & Tất Niên 2026</span>
              </div>
              <h1 className="banner-main-heading">
                Tuyệt Tác Quà Biếu <br />
                <span className="heading-highlight">Trao Trọn Thành Ý</span>
              </h1>
              <p className="banner-description">
                Bộ sưu tập giỏ quà Tết sơn mài, hộp quà tất niên doanh nghiệp, rượu vang nhập khẩu và yến sào thượng hạng. Tinh tế, đẳng cấp, mang trọn vẹn lời chúc An Khang Thịnh Vượng.
              </p>

              <div className="banner-promo-codes">
                <div className="promo-tag-pill">
                  <Tag className="w-4 h-4 text-[#731328]" />
                  <span>Mã: <strong>TET2026</strong> (Giảm 10% đơn doanh nghiệp)</span>
                </div>
                <div className="promo-tag-pill">
                  <Truck className="w-4 h-4 text-[#731328]" />
                  <span>Mã: <strong>FREESHIP</strong> (Giao tận nơi toàn quốc)</span>
                </div>
              </div>
            </div>

            {/* Banner Right Image Showcase */}
            <div className="banner-visual-side">
              <div className="hero-food-card-feature">
                <img
                  src="https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80"
                  alt="Giỏ quà tết thượng hạng"
                  className="hero-feature-img"
                />
                <div className="hero-feature-badge">
                  <span className="badge-title">Set Quà Tết Hoàng Gia</span>
                  <span className="badge-price">1.250.000 ₫</span>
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
