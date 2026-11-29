import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Star, Package, Sparkles } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';
import { useCart } from '../../hooks/useCart';

const ProductCard = ({ product }) => {
  const { addToCart } = useCart();

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, 1);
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
          <span>{product.preparationTime || 'Đóng hộp cao cấp'}</span>
        </span>
      </Link>

      <div className="food-card-details">
        <div className="food-card-meta">
          <span className="food-category-label">
            {product.category?.name || 'Hộp quà cao cấp'}
          </span>
          <span className="food-rating-badge">
            <Star className="w-3.5 h-3.5 fill-[#731328] text-[#731328]" />
            <span>{product.rating || '5.0'}</span>
          </span>
        </div>

        <Link to={`/products/${product.slug}`} className="food-title-link">
          <h3 className="food-title-text group-hover:text-[#8C1A33] transition-colors line-clamp-2">
            {product.name}
          </h3>
        </Link>
        <p className="food-short-desc">{product.description}</p>

        <div className="food-card-bottom-row">
          <div className="price-container">
            <span className="current-price-tag">{formatCurrency(product.price)}</span>
            {product.originalPrice > product.price && (
              <span className="original-price-tag">{formatCurrency(product.originalPrice)}</span>
            )}
          </div>
          <button
            onClick={handleAddToCart}
            className="btn-add-to-cart inline-flex items-center gap-1.5"
            title="Thêm vào giỏ hàng"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Chọn mua</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
