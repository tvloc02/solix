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

  return (
    <div className="product-list-page-wrapper">
      {/* ============================================================
          BANNER LỚN BÊN TRÊN (THEO YÊU CẦU CỦA NGƯỜI DÙNG)
          ============================================================ */}
      <section className="food-hero-banner">
        <div className="store-container-inner">
          <div className="banner-grid-layout">
            {/* Banner Left Info */}
            <div className="banner-text-side">
              <div className="banner-badge-capsule">
                <Sparkles className="w-4 h-4 text-[#731328]" />
                <span>Bộ Sưu Tập Quà Biếu & Quà Tết 2026</span>
              </div>
              <h1 className="banner-main-heading">
                Tuyệt Tác Quà Biếu <br />
                <span className="heading-highlight">Trao Trọn Thành Ý</span>
              </h1>
              <p className="banner-description">
                Đa dạng giỏ quà Tết cao cấp, hộp quà tất niên doanh nghiệp, rượu vang nhập khẩu và yến sào Khánh Hòa. Đóng gói hộp gấm sang trọng, xuất hóa đơn VAT và giao quà tận nơi đúng hẹn.
              </p>

              <div className="banner-promo-codes">
                <div className="promo-tag-pill">
                  <Tag className="w-4 h-4 text-[#731328]" />
                  <span>Mã: <strong>TET2026</strong> (Chiết khấu 10% doanh nghiệp)</span>
                </div>
                <div className="promo-tag-pill">
                  <Truck className="w-4 h-4 text-[#731328]" />
                  <span>Mã: <strong>FREESHIP</strong> (Giao hàng toàn quốc)</span>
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
                  <span className="badge-title">Hộp Quà Tết Phú Quý VIP</span>
                  <span className="badge-price">1.250.000 ₫</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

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
