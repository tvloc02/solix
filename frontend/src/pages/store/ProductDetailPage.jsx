import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Star, Package, ShoppingBag, ShieldCheck, ArrowLeft, Plus, Minus, Gift, CheckCircle2 } from 'lucide-react';
import { productApi } from '../../api/product.api';
import { formatCurrency } from '../../utils/formatCurrency';
import { useCart } from '../../hooks/useCart';
import Loading from '../../components/common/Loading';

const ProductDetailPage = () => {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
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
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [slug]);

  if (loading) return <Loading text="Đang tải chi tiết set quà tặng..." />;
  if (!product) return <div className="text-center py-20 text-[#6B4E54]">Không tìm thấy set quà tặng.</div>;

  const handleAddToCart = () => {
    addToCart(product, quantity, selectedVariant, note);
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2500);
  };

  return (
    <div className="store-container-inner py-10">
      <Link to="/products" className="inline-flex items-center gap-2 text-sm font-semibold text-[#731328] hover:underline mb-6">
        <ArrowLeft className="w-4 h-4" /> Quay lại bộ sưu tập quà tặng
      </Link>

      <div className="bg-white border border-[#F3DCB7] rounded-3xl p-6 md:p-10 shadow-lg grid grid-cols-1 md:grid-cols-2 gap-10">
        {/* Product Image */}
        <div className="rounded-2xl overflow-hidden bg-[#FDEFD6] border border-[#F3DCB7] aspect-square">
          <img
            src={product.images && product.images[0] ? product.images[0] : 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=700&q=80'}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Product Details */}
        <div className="flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 text-xs mb-3">
              <span className="px-3 py-1 rounded-full bg-[#FDEFD6] text-[#731328] font-bold uppercase tracking-wider border border-[#731328]/30">
                {product.category?.name || 'Quà Tết Thượng Hạng'}
              </span>
              <span className="flex items-center gap-1 text-[#731328] font-bold">
                <Star className="w-4 h-4 fill-current" /> {product.rating} ({product.reviewsCount} đánh giá)
              </span>
              <span className="flex items-center gap-1 text-[#6B4E54] font-medium">
                <Package className="w-4 h-4 text-[#731328]" /> {product.preparationTime || 'Đóng hộp cao cấp'}
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-extrabold text-[#731328] mb-4 leading-tight">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-4 mb-6">
              <span className="text-3xl font-extrabold text-[#731328]">
                {formatCurrency(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <span className="text-base text-[#8C6D73] line-through font-medium">
                  {formatCurrency(product.originalPrice)}
                </span>
              )}
            </div>

            <p className="text-sm text-[#4A2028] leading-relaxed mb-6">
              {product.description}
            </p>

            {/* Variant / Packaging Options */}
            <div className="mb-6">
              <label className="text-xs font-bold text-[#731328] uppercase tracking-wider block mb-2">
                Quy cách đóng gói & Phụ kiện
              </label>
              <div className="flex flex-wrap gap-2">
                {['Hộp tiêu chuẩn', 'Hộp sơn mài cao cấp', 'Kèm thiệp chúc Tết', 'Đóng túi quà VIP'].map((opt) => (
                  <button
                    key={opt}
                    onClick={() => setSelectedVariant(opt)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      selectedVariant === opt
                        ? 'bg-[#731328] text-[#FDEFD6] border-[#731328] shadow-sm'
                        : 'bg-white text-[#4A2028] border-[#F3DCB7] hover:border-[#731328]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Note / Greetings */}
            <div className="mb-6">
              <label className="text-xs font-bold text-[#731328] uppercase tracking-wider block mb-2">
                Nội dung lời chúc in trên thiệp / Ghi chú doanh nghiệp
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="VD: Chúc Mừng Năm Mới - Công ty ABC kính tặng, giao trước 17h..."
                className="w-full bg-[#FFF9ED] border border-[#F3DCB7] rounded-xl px-3.5 py-2.5 text-xs text-[#2A1016] placeholder-[#8C6D73] outline-none focus:border-[#731328]"
              />
            </div>
          </div>

          {/* Quantity & Add button */}
          <div className="pt-6 border-t border-[#F3DCB7] flex items-center gap-4">
            <div className="flex items-center bg-[#FFF9ED] border border-[#F3DCB7] rounded-xl p-1">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#731328] hover:bg-[#FDEFD6]"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center font-bold text-sm text-[#731328]">{quantity}</span>
              <button
                onClick={() => setQuantity(quantity + 1)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#731328] hover:bg-[#FDEFD6]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={handleAddToCart}
              className="flex-1 py-3 px-6 rounded-xl bg-[#731328] hover:bg-[#8C1A33] text-[#FDEFD6] font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all active:scale-95"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Thêm vào giỏ quà</span>
            </button>
          </div>

          {addedNotice && (
            <div className="mt-4 p-3 rounded-xl bg-[#FDEFD6] border border-[#731328]/30 text-[#731328] text-xs font-semibold flex items-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4" />
              <span>Đã thêm set quà vào giỏ hàng thành công!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;
