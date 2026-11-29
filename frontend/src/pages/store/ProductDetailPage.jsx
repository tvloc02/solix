import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  Star, Package, ShoppingBag, ShieldCheck, ArrowLeft, 
  Plus, Minus, Gift, CheckCircle2, Truck, Sparkles, 
  ChevronRight, Heart, Share2, Award, Zap
} from 'lucide-react';
import { productApi } from '../../api/product.api';
import { formatCurrency } from '../../utils/formatCurrency';
import { useCart } from '../../hooks/useCart';
import Loading from '../../components/common/Loading';

const ProductDetailPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState('Hộp tiêu chuẩn');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCart();
  const [addedNotice, setAddedNotice] = useState(false);

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        const res = await productApi.getBySlug(slug);
        setProduct(res.data);
        setActiveImageIndex(0);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [slug]);

  if (loading) return <Loading text="Đang tải chi tiết set quà tặng cao cấp..." />;
  if (!product) {
    return (
      <div className="store-container-inner py-20 text-center">
        <h2 style={{ fontSize: '22px', fontWeight: 900, color: '#731328', marginBottom: '12px', fontFamily: 'var(--font-display)' }}>
          Không Tìm Thấy Món Quà Tặng Này
        </h2>
        <p style={{ color: '#8C5963', marginBottom: '24px' }}>
          Món quà bạn tìm kiếm có thể đã hết hàng hoặc thay đổi đường dẫn.
        </p>
        <Link to="/products" className="solix-btn-primary">
          <ArrowLeft size={16} /> Quay lại Bộ sưu tập quà Tết
        </Link>
      </div>
    );
  }

  const images = (product.images && product.images.length > 0)
    ? product.images
    : ['https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=700&q=80'];

  const currentImage = images[activeImageIndex] || images[0];

  const handleAddToCart = () => {
    addToCart(product, quantity, selectedVariant, note);
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 3000);
  };

  const handleBuyNow = () => {
    addToCart(product, quantity, selectedVariant, note);
    navigate('/checkout');
  };

  const packagingOptions = [
    'Hộp tiêu chuẩn',
    'Hộp gỗ sơn mài cao cấp',
    'Kèm thiệp chúc Tết mạ vàng',
    'Đóng túi quà VIP sang trọng'
  ];

  return (
    <div className="store-container-inner store-page-spacing">
      {/* 1. Breadcrumb */}
      <div className="solix-breadcrumb">
        <Link to="/">Trang chủ</Link>
        <ChevronRight size={14} />
        <Link to="/products">Bộ sưu tập quà tặng</Link>
        <ChevronRight size={14} />
        {product.category?.name && (
          <>
            <Link to={`/products?category=${product.category?.slug}`}>{product.category.name}</Link>
            <ChevronRight size={14} />
          </>
        )}
        <span style={{ color: '#731328', fontWeight: 700 }}>{product.name}</span>
      </div>

      {/* Nút quay lại */}
      <div style={{ marginBottom: '18px' }}>
        <Link
          to="/products"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '13px',
            fontWeight: 700,
            color: '#731328',
            textDecoration: 'none',
            padding: '6px 12px',
            borderRadius: '10px',
            background: '#FFF9ED',
            border: '1px solid #F3DCB7',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#FDEFD6';
            e.currentTarget.style.transform = 'translateX(-3px)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = '#FFF9ED';
            e.currentTarget.style.transform = 'translateX(0)';
          }}
        >
          <ArrowLeft size={15} /> Quay lại danh sách quà tặng
        </Link>
      </div>

      {/* 2. Main Product Detail Card */}
      <div className="solix-pdetail-card">
        <div className="solix-pdetail-grid">
          {/* ================= CỘT TRÁI: ẢNH SẢN PHẨM & THƯ VIỆN ================= */}
          <div className="solix-pdetail-media">
            {/* Ảnh chính tỷ lệ 1:1 hoàn hảo */}
            <div className="solix-pdetail-img-box">
              <img
                src={currentImage}
                alt={product.name}
                className="solix-pdetail-img"
              />
              <span className="solix-pdetail-badge-corner">
                Set Quà Tết 2026
              </span>
            </div>

            {/* Dải thumbnail nếu có nhiều ảnh */}
            {images.length > 1 && (
              <div className="solix-pdetail-thumbs">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    className={`solix-pdetail-thumb-btn ${activeImageIndex === idx ? 'active' : ''}`}
                  >
                    <img src={img} alt={`Thumb ${idx + 1}`} className="solix-pdetail-thumb-img" />
                  </button>
                ))}
              </div>
            )}

            {/* 4 Cam kết chất lượng đóng gói ngay dưới ảnh */}
            <div className="solix-pdetail-guarantees">
              <div className="solix-guarantee-item">
                <ShieldCheck size={18} style={{ color: '#731328', flexShrink: 0 }} />
                <span>100% Chính Hãng Nhập Khẩu</span>
              </div>
              <div className="solix-guarantee-item">
                <Gift size={18} style={{ color: '#731328', flexShrink: 0 }} />
                <span>Hộp Quà & Thiệp Chúc Mừng</span>
              </div>
              <div className="solix-guarantee-item">
                <Truck size={18} style={{ color: '#731328', flexShrink: 0 }} />
                <span>Giao Nhanh Toàn Quốc</span>
              </div>
              <div className="solix-guarantee-item">
                <Award size={18} style={{ color: '#731328', flexShrink: 0 }} />
                <span>Đổi Trả Miễn Phí 48 Giờ</span>
              </div>
            </div>
          </div>

          {/* ================= CỘT PHẢI: THÔNG TIN CHI TIẾT & ĐẶT HÀNG ================= */}
          <div className="solix-pdetail-info">
            {/* Meta Row: Danh mục, Đánh giá, Đóng gói */}
            <div className="solix-pdetail-meta-row">
              <span className="solix-pdetail-cat-badge">
                {product.category?.name || 'Quà Tết Thượng Hạng'}
              </span>
              <span className="solix-pdetail-rating">
                <Star size={15} style={{ fill: '#F59E0B', color: '#F59E0B' }} />
                <span>{product.rating || 4.8} ({product.reviewsCount || 165} đánh giá)</span>
              </span>
              <span style={{ fontSize: '12px', color: '#15803D', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <CheckCircle2 size={14} /> Sẵn sàng đóng gói trao tay
              </span>
            </div>

            {/* Tiêu đề sản phẩm */}
            <h1 className="solix-pdetail-title">
              {product.name}
            </h1>

            {/* Khối giá bán nổi bật */}
            <div className="solix-pdetail-price-box">
              <span className="solix-pdetail-price-current">
                {formatCurrency(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <>
                  <span className="solix-pdetail-price-old">
                    {formatCurrency(product.originalPrice)}
                  </span>
                  <span className="solix-pdetail-save-badge">
                    Tiết kiệm {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%
                  </span>
                </>
              )}
            </div>

            {/* Mô tả set quà */}
            <div className="solix-pdetail-desc">
              {product.description || 'Bộ sưu tập giỏ quà tết và hộp quà doanh nghiệp hảo hạng từ Solix Gifts. Kết hợp tinh túy từ các loại hạt dinh dưỡng thượng hạng, rượu vang nhập khẩu cao cấp và yến sào thiên nhiên, trao trọn vẹn lời chúc An Khang Thịnh Vượng.'}
            </div>

            {/* Lựa chọn Quy cách đóng gói (Variant chips) */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                <Package size={14} /> Quy Cách Đóng Gói & Phụ Kiện
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {packagingOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSelectedVariant(opt)}
                    className={`solix-variant-chip ${selectedVariant === opt ? 'active' : ''}`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Lời chúc in trên thiệp / Ghi chú */}
            <div style={{ marginBottom: '22px' }}>
              <label style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                <Sparkles size={14} /> Nội Dung Lời Chúc In Trên Thiệp / Ghi Chú Doanh Nghiệp
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="VD: Chúc Mừng Năm Mới - Công ty ABC kính tặng, giao trước 17h..."
                className="solix-input"
                style={{ padding: '11px 16px', fontSize: '13px' }}
              />
            </div>

            {/* Hàng nút bấm: Số lượng + Thêm vào giỏ + Mua ngay */}
            <div className="solix-pdetail-actions">
              {/* Stepper số lượng */}
              <div className="solix-qty-wrapper">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="solix-qty-btn"
                  title="Giảm số lượng"
                >
                  <Minus size={15} />
                </button>
                <span className="solix-qty-value">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(quantity + 1)}
                  className="solix-qty-btn"
                  title="Tăng số lượng"
                >
                  <Plus size={15} />
                </button>
              </div>

              {/* Nút Thêm vào giỏ quà */}
              <button
                type="button"
                onClick={handleAddToCart}
                className="solix-btn-add-cart"
              >
                <ShoppingBag size={18} />
                <span>Thêm Vào Giỏ Quà</span>
              </button>

              {/* Nút Mua ngay (Thanh toán tức thì) */}
              <button
                type="button"
                onClick={handleBuyNow}
                className="solix-btn-buy-now"
              >
                <Zap size={18} />
                <span>Mua Ngay</span>
              </button>
            </div>

            {/* Thông báo toast khi thêm vào giỏ thành công */}
            {addedNotice && (
              <div style={{
                padding: '14px 18px',
                borderRadius: '14px',
                background: '#F0FDF4',
                border: '1.5px solid #86EFAC',
                color: '#166534',
                fontSize: '13px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                boxShadow: '0 4px 14px rgba(22, 101, 52, 0.12)',
                animation: 'fadeIn 0.25s ease'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle2 size={18} color="#16A34A" />
                  <span>Đã thêm <strong>{quantity} x {product.name}</strong> vào giỏ hàng thành công!</span>
                </div>
                <Link
                  to="/cart"
                  style={{
                    color: '#15803D',
                    textDecoration: 'underline',
                    fontWeight: 800,
                    fontSize: '12.5px'
                  }}
                >
                  Xem giỏ hàng →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;