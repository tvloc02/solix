import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Gift, Package, Sparkles, Tag, Truck,
  Search, SlidersHorizontal
} from 'lucide-react';
import { productApi } from '../../api/product.api';
import ProductCard from '../../components/store/ProductCard';
import CategoryMenu from '../../components/store/CategoryMenu';
import Loading from '../../components/common/Loading';
import Pagination from '../../components/common/Pagination';

const ProductListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get('category');
  const searchUrlParam = searchParams.get('search') || '';

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState(null);
  const [search, setSearch] = useState(searchUrlParam);
  const [sort, setSort] = useState('popular');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Load categories and sync active category from URL
  useEffect(() => {
    productApi.getCategories().then((res) => {
      const cats = res.data || [];
      setCategories(cats);
      if (categoryParam) {
        const found = cats.find((c) => c.slug === categoryParam);
        if (found) setActiveCategory(found._id);
      }
    });
  }, [categoryParam]);

  // Sync search input if URL changes
  useEffect(() => {
    if (searchUrlParam) {
      setSearch(searchUrlParam);
    }
  }, [searchUrlParam]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await productApi.getAll({
        page: currentPage,
        limit: 12,
        category: activeCategory || undefined,
        search: search.trim() || undefined,
        sort: sort || undefined
      });
      setProducts(res.data?.items || []);
      setTotalPages(res.data?.pagination?.totalPages || 1);
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [activeCategory, sort, currentPage]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchProducts();
  };

  const handleSelectCategory = (catId) => {
    setActiveCategory(catId);
    setCurrentPage(1);
    if (catId) {
      const cat = categories.find((c) => c._id === catId);
      if (cat) setSearchParams({ category: cat.slug });
    } else {
      setSearchParams({});
    }
  };

  const currentCategory = categories.find((c) => c._id === activeCategory || c.slug === categoryParam);
  const layoutConfig = currentCategory?.layoutConfig || {};
  const isFullBanner = layoutConfig.layoutType === 'full-banner';
  const isRightText = layoutConfig.layoutType === 'split' && layoutConfig.splitDirection === 'right-text';

  return (
    <div className="product-list-page-wrapper">
      {/* ============================================================
          BANNER BÊN TRÊN (HỖ TRỢ CẢ 2 BỐ CỤC: FULL-BANNER HOẶC SPLIT)
          ============================================================ */}
      {isFullBanner ? (
        /* CHẾ ĐỘ 1: ẢNH BANNER TOÀN CHIỀU RỘNG */
        <section
          className="category-full-banner-hero"
          style={{
            position: 'relative',
            width: '100%',
            minHeight: layoutConfig.bannerHeight || '420px',
            backgroundImage: `url(${layoutConfig.bannerImage || currentCategory?.image || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1920&q=80'})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            display: 'flex',
            alignItems: 'center',
            borderBottom: '3px solid #F3DCB7'
          }}
        >
          {/* Lớp phủ mờ màu sắc theo cấu hình */}
          <div style={{
            position: 'absolute',
            inset: 0,
            background: layoutConfig.bannerOverlay === 'wine-dark'
              ? 'linear-gradient(90deg, rgba(88, 14, 30, 0.92) 0%, rgba(115, 19, 40, 0.68) 50%, rgba(88, 14, 30, 0.35) 100%)'
              : layoutConfig.bannerOverlay === 'subtle'
              ? 'rgba(0, 0, 0, 0.42)'
              : 'transparent'
          }} />

          <div className="store-container-inner" style={{ position: 'relative', zIndex: 2, width: '100%', padding: '40px 64px' }}>
            <div style={{ maxWidth: '720px' }}>
              {(layoutConfig.bannerBadge || 'BỘ SƯU TẬP QUÀ TẶNG') && (
                <div className="banner-badge-capsule" style={{ background: 'rgba(255, 255, 255, 0.95)', border: '1.5px solid #D4AF37', color: '#731328', boxShadow: '0 4px 15px rgba(0,0,0,0.1)' }}>
                  <Sparkles className="w-4 h-4 text-[#D97706]" />
                  <span>{layoutConfig.bannerBadge || 'BỘ SƯU TẬP QUÀ TẶNG'}</span>
                </div>
              )}
              <h1 className="banner-main-heading" style={{ color: '#FFFFFF', textShadow: '0 3px 12px rgba(0,0,0,0.45)', fontSize: '46px', fontWeight: 900, marginBottom: '14px' }}>
                {layoutConfig.bannerTitle || currentCategory?.name || 'Bộ Sưu Tập Thượng Hạng'}
              </h1>
              {(layoutConfig.bannerSubtitle || currentCategory?.description) && (
                <p className="banner-description" style={{ color: '#FDEFD6', fontSize: '16px', lineHeight: 1.6, opacity: 0.95, textShadow: '0 1px 6px rgba(0,0,0,0.4)', marginBottom: '20px' }}>
                  {layoutConfig.bannerSubtitle || currentCategory?.description}
                </p>
              )}
              {(layoutConfig.promoCode1 || layoutConfig.promoCode2) && (
                <div className="banner-promo-codes" style={{ marginTop: '16px' }}>
                  {layoutConfig.promoCode1 && (
                    <div className="promo-tag-pill" style={{ background: '#FFFFFF', border: '1.5px dashed #731328', color: '#731328' }}>
                      <Tag className="w-4 h-4 text-[#731328]" />
                      <span>{layoutConfig.promoCode1}</span>
                    </div>
                  )}
                  {layoutConfig.promoCode2 && (
                    <div className="promo-tag-pill" style={{ background: '#FFFFFF', border: '1.5px dashed #731328', color: '#731328' }}>
                      <Truck className="w-4 h-4 text-[#731328]" />
                      <span>{layoutConfig.promoCode2}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        /* CHẾ ĐỘ 2: BỐ CỤC CHIA ĐÔI (SPLIT SHOWCASE) - HỖ TRỢ ĐỔI HƯỚNG TRÁI / PHẢI */
        <section className="food-hero-banner" style={{ background: 'linear-gradient(135deg, #FDFBF7 0%, #FFF5E4 45%, #F8E7C8 100%)', borderBottom: '2px solid #F3DCB7' }}>
          <div className="store-container-inner">
            <div className="banner-grid-layout" style={{ display: 'grid', gridTemplateColumns: isRightText ? '0.85fr 1.15fr' : '1.15fr 0.85fr', gap: '48px', alignItems: 'center' }}>
              
              {/* PHẦN CHỮ (VĂN BẢN TIÊU ĐỀ) */}
              <div className="banner-text-side" style={{ order: isRightText ? 2 : 1 }}>
                <div className="banner-badge-capsule" style={{ background: 'rgba(253, 239, 214, 0.5)', border: '1px solid #C89D52', color: '#580E1E', borderRadius: '9999px', boxShadow: '0 2px 10px rgba(200, 157, 82, 0.12)' }}>
                  <Sparkles className="w-4 h-4 text-[#731328]" />
                  <span>{layoutConfig.bannerBadge || 'BỘ SƯU TẬP QUÀ BIẾU & QUÀ TẾT 2026'}</span>
                </div>

                <h1 className="banner-main-heading" style={{ fontSize: '44px', fontWeight: 900, color: '#580E1E', lineHeight: 1.18, marginBottom: '16px' }}>
                  {layoutConfig.bannerTitle || (currentCategory ? currentCategory.name : (
                    <>
                      Tuyệt Tác Quà Biếu <br />
                      <span className="heading-highlight" style={{ color: '#8C1A33', textDecoration: 'none', background: 'linear-gradient(90deg, #731328 0%, #A23E15 50%, #C2630A 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                        Trao Trọn Thành Ý
                      </span>
                    </>
                  ))}
                </h1>

                <p className="banner-description" style={{ fontSize: '15.5px', color: '#4A2028', lineHeight: 1.68, maxWidth: '640px', marginBottom: '24px' }}>
                  {layoutConfig.bannerSubtitle || (currentCategory?.description || 'Đa dạng giỏ quà Tết cao cấp, hộp quà tất niên doanh nghiệp, rượu vang nhập khẩu và yến sào Khánh Hòa. Đóng gói hộp gấm sang trọng, xuất hóa đơn VAT và giao quà tận nơi đúng hẹn.')}
                </p>

                <div className="banner-promo-codes" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                  <div className="promo-tag-pill" style={{ background: '#FFFFFF', border: '1px dashed #731328', color: '#4A1A22', borderRadius: '9999px', padding: '8px 22px', boxShadow: '0 2px 8px rgba(115, 19, 40, 0.05)' }}>
                    <Tag className="w-4 h-4 text-[#731328]" />
                    <span>{layoutConfig.promoCode1 || 'Mã: TET2026 (Chiết khấu 10% doanh nghiệp)'}</span>
                  </div>
                  <div className="promo-tag-pill" style={{ background: '#FFFFFF', border: '1px dashed #731328', color: '#4A1A22', borderRadius: '9999px', padding: '8px 22px', boxShadow: '0 2px 8px rgba(115, 19, 40, 0.05)' }}>
                    <Truck className="w-4 h-4 text-[#731328]" />
                    <span>{layoutConfig.promoCode2 || 'Mã: FREESHIP (Giao hàng toàn quốc)'}</span>
                  </div>
                </div>
              </div>

              {/* PHẦN ẢNH SẢN PHẨM NỔI BẬT */}
              <div className="banner-visual-side" style={{ order: isRightText ? 1 : 2 }}>
                <div className="hero-food-card-feature" style={{
                  borderRadius: '24px',
                  overflow: 'hidden',
                  border: '1px solid rgba(115, 19, 40, 0.15)',
                  boxShadow: '0 20px 45px -10px rgba(115, 19, 40, 0.25)',
                  position: 'relative',
                  background: 'transparent'
                }}>
                  <img
                    src={layoutConfig.featuredProductImage || currentCategory?.image || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80'}
                    alt={layoutConfig.featuredProductName || 'Quà Tết Thượng Hạng'}
                    className="hero-feature-img"
                    style={{ width: '100%', height: '360px', objectFit: 'cover' }}
                  />

                  {/* Huy hiệu góc VIP */}
                  <div style={{
                    position: 'absolute',
                    top: '16px',
                    left: '16px',
                    background: 'rgba(253, 239, 214, 0.95)',
                    color: '#731328',
                    padding: '5px 12px',
                    borderRadius: '20px',
                    fontSize: '11px',
                    fontWeight: 800,
                    boxShadow: '0 4px 10px rgba(0,0,0,0.15)',
                    border: '1px solid #E6CA9E'
                  }}>
                    ★ TUYỆT PHẨM NỔI BẬT
                  </div>

                  <div className="hero-feature-badge" style={{
                    position: 'absolute',
                    bottom: '16px',
                    left: '16px',
                    right: '16px',
                    background: 'rgba(115, 19, 40, 0.93)',
                    backdropFilter: 'blur(8px)',
                    color: '#FDEFD6',
                    padding: '12px 20px',
                    borderRadius: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    border: '1px solid rgba(253, 239, 214, 0.35)'
                  }}>
                    <span className="badge-title" style={{ fontSize: '14px', fontWeight: 700 }}>
                      {layoutConfig.featuredProductName || (currentCategory ? `${currentCategory.name} Phú Quý VIP` : 'Hộp Quà Tết Phú Quý VIP')}
                    </span>
                    <span className="badge-price" style={{ fontSize: '18px', fontWeight: 900, color: '#FFD166' }}>
                      {(layoutConfig.featuredProductPrice || 1250000).toLocaleString('vi-VN')} ₫
                    </span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>
      )}

      {/* ============================================================
          DANH SÁCH QUÀ CÁP & BỘ LỌC TÌM KIẾM
          ============================================================ */}
      <section className="main-products-section">
        <div className="store-container-inner">
          {/* Section Header */}
          <div className="section-title-bar">
            <div>
              <div className="title-tag-line">
                <Gift className="w-4 h-4 text-[#731328]" />
                <span>Bộ Sưu Tập Đầy Đủ</span>
              </div>
              <h2 className="section-heading-text">Danh Sách Quà Cáp & Hộp Quà Biếu</h2>
              <p className="section-subtext">
                Lựa chọn hoàn hảo cho đối tác, khách hàng, nhân viên và gia đình dịp lễ Tết, tất niên
              </p>
            </div>

            {/* Controls: Search in list & Sort (ĐÃ ĐƯỢC CHUẨN HÓA STYLES PILL) */}
            <div className="filter-controls-group">
              <form onSubmit={handleSearchSubmit} className="search-filter-box">
                <Search className="w-4 h-4 text-[#731328] shrink-0" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm giỏ quà, hộp quà..."
                  className="search-filter-input"
                />
              </form>

              <div className="sort-select-box">
                <SlidersHorizontal className="w-4 h-4 text-[#731328] shrink-0" />
                <select
                  value={sort}
                  onChange={(e) => { setSort(e.target.value); setCurrentPage(1); }}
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

          {/* Category Filter Pills (Icon & Text hoàn toàn cân bằng) */}
          <CategoryMenu
            categories={categories}
            activeCategory={activeCategory}
            onSelectCategory={handleSelectCategory}
          />

          {/* Products Grid */}
          {loading ? (
            <Loading text="Đang chuẩn bị bộ sưu tập quà tặng..." />
          ) : products.length === 0 ? (
            <div className="empty-products-box">
              <p>Không tìm thấy set quà nào phù hợp với bộ lọc hiện tại.</p>
              <button
                onClick={() => { setActiveCategory(null); setSearch(''); setSearchParams({}); setCurrentPage(1); }}
                className="btn-reset-filters inline-flex items-center gap-1.5"
              >
                <Gift className="w-4 h-4" />
                <span>Xem tất cả quà tặng</span>
              </button>
            </div>
          ) : (
            <>
              <div className="products-card-grid">
                {products.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>

              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </div>
      </section>
    </div>
  );
};

export default ProductListPage;
