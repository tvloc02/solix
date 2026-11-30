import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Star, Package, Sparkles, Zap, Check } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';
import { useCart } from '../../hooks/useCart';

const ProductCard = ({ product }) => {
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [justAdded, setJustAdded] = useState(false);

  const hasDiscount = product.originalPrice && product.originalPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1600);
  };

  const handleBuyNow = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, 1);
    navigate('/checkout');
  };

  const imageSrc = product.images && product.images[0] 
    ? product.images[0] 
    : 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=700&q=80';

  return (
    <div className="food-item-card group">
      <Link to={`/products/${product.slug}`} className="food-img-wrapper block">
        <img
          src={imageSrc}
          alt={product.name}
          className="food-cover-image"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=700&q=80';
          }}
        />
        {product.isFeatured && (
          <span className="card-badge-hot inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            <span>Quà Nổi Bật</span>
          </span>
        )}
        <span className="card-time-pill inline-flex items-center gap-1">
          <Package className="w-3 h-3" />
          <span>{product.preparationTime || 'Kèm túi quà cao cấp'}</span>
        </span>
      </Link>

      <div className="food-card-details">
        <div className="food-card-meta">
          <span className="food-category-label">
            {product.category?.name || 'Hạt & Mứt Tết'}
          </span>
          <span className="food-rating-badge">
            <Star className="w-3.5 h-3.5 fill-[#731328] text-[#731328]" />
            <span>{product.rating || '4.8'}</span>
          </span>
        </div>

        <Link to={`/products/${product.slug}`} className="food-title-link">
          <h3 className="food-title-text group-hover:text-[#8C1A33] transition-colors line-clamp-2">
            {product.name}
          </h3>
        </Link>
        <p className="food-short-desc">{product.description}</p>

        {/* Khối giá bên trên và 2 nút bấm bên dưới */}
        <div className="food-card-bottom-row">
          {/* Dòng trên: Giá bán hiện tại, Giá gốc gạch ngang bên trái & Badge % giảm giá bên phải (nếu có chênh lệch) */}
          <div className="food-card-price-row">
            <div className="price-container">
              <span className="current-price-tag">{formatCurrency(product.price)}</span>
              {hasDiscount && (
                <span className="original-price-tag">{formatCurrency(product.originalPrice)}</span>
              )}
            </div>

            {hasDiscount && discountPercent > 0 && (
              <span className="food-card-discount-badge">
                -{discountPercent}%
              </span>
            )}
          </div>

          {/* Dòng dưới: 2 button Thêm vào giỏ và Mua ngay */}
          <div className="food-card-btn-grid">
            <button
              type="button"
              onClick={handleAddToCart}
              className={`btn-card-add ${justAdded ? 'just-added' : ''}`}
              title="Thêm vào giỏ hàng"
            >
              {justAdded ? (
                <>
                  <Check size={14} />
                  <span>Đã thêm</span>
                </>
              ) : (
                <>
                  <ShoppingBag size={14} />
                  <span>Thêm vào giỏ</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleBuyNow}
              className="btn-card-buy"
              title="Mua ngay (Chuyển sang thanh toán)"
            >
              <Zap size={14} />
              <span>Mua ngay</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;