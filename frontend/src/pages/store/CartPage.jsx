import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag, Tag } from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import { formatCurrency } from '../../utils/formatCurrency';
import { orderApi } from '../../api/order.api';

const CartPage = () => {
  const { cartItems, updateQuantity, removeFromCart, clearCart, subtotal } = useCart();
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState({ text: '', type: '' });
  const navigate = useNavigate();

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const res = await orderApi.checkCoupon(couponCode, subtotal);
      setCouponDiscount(res.data.discountAmount);
      setCouponMsg({ text: `Áp dụng mã thành công! Giảm ${formatCurrency(res.data.discountAmount)}`, type: 'success' });
    } catch (err) {
      setCouponDiscount(0);
      setCouponMsg({ text: err.message, type: 'error' });
    }
  };

  const deliveryFee = subtotal >= 200000 ? 0 : 15000;
  const finalTotal = Math.max(0, subtotal - couponDiscount + deliveryFee);

  if (cartItems.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center">
        <div className="w-20 h-20 rounded-full bg-pink-500/10 border border-pink-500/20 flex items-center justify-center mx-auto mb-6 text-pink-400">
          <ShoppingBag className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold text-[#731328] mb-2">Giỏ hàng của bạn đang trống</h2>
        <p className="text-sm text-[#6B4E54] mb-8">Hãy chọn cho mình các set quà Tết, quà tất niên sang trọng để gửi trao người thân và đối tác nhé!</p>
        <Link to="/products" className="btn-pill-primary">
          Khám phá bộ sưu tập quà tặng
        </Link>
      </div>
    );
  }

  return (
    <div className="store-container-inner py-10">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-extrabold text-[#731328]">Giỏ Hàng Của Bạn</h1>
        <button
          onClick={clearCart}
          className="text-xs text-[#731328] hover:underline flex items-center gap-1 font-semibold"
        >
          <Trash2 className="w-3.5 h-3.5" /> Xóa toàn bộ
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart items list */}
        <div className="lg:col-span-2 space-y-4">
          {cartItems.map((item) => (
            <div
              key={`${item.product._id}_${item.variantName}`}
              className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center justify-between gap-4 backdrop-blur-md"
            >
              <div className="flex items-center gap-4">
                <img
                  src={item.product.images && item.product.images[0] ? item.product.images[0] : ''}
                  alt={item.product.name}
                  className="w-16 h-16 rounded-xl object-cover bg-slate-900 border border-white/10"
                />
                <div>
                  <h4 className="text-sm font-bold text-white">{item.product.name}</h4>
                  <span className="text-xs text-pink-400 block">{item.variantName}</span>
                  {item.note && <span className="text-[11px] text-slate-400 italic">"{item.note}"</span>}
                  <div className="text-sm font-extrabold text-[#38bdf8] mt-1">
                    {formatCurrency(item.price)}
                  </div>
                </div>
              </div>

              {/* Quantity controls */}
              <div className="flex items-center gap-3">
                <div className="flex items-center bg-slate-900 border border-white/10 rounded-xl p-1">
                  <button
                    onClick={() => updateQuantity(item.product._id, item.variantName, item.quantity - 1)}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center text-xs font-bold text-white">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.product._id, item.variantName, item.quantity + 1)}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  onClick={() => removeFromCart(item.product._id, item.variantName)}
                  className="text-slate-500 hover:text-rose-400 p-2"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-xl h-fit">
          <h3 className="text-base font-bold text-white mb-4">Tóm tắt đơn hàng</h3>

          {/* Coupon Code Input */}
          <div className="mb-6">
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Mã giảm giá (VD: SOLIX50)"
                className="flex-1 bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 uppercase outline-none focus:border-pink-500"
              />
              <button
                onClick={handleApplyCoupon}
                className="px-4 py-2 bg-pink-600 hover:bg-pink-500 text-white rounded-xl text-xs font-bold transition-colors"
              >
                Áp dụng
              </button>
            </div>
            {couponMsg.text && (
              <span className={`text-[11px] font-medium ${couponMsg.type === 'success' ? 'text-emerald-400' : 'text-rose-400'}`}>
                {couponMsg.text}
              </span>
            )}
          </div>

          <div className="space-y-3 text-sm border-t border-white/10 pt-4 mb-6">
            <div className="flex justify-between text-slate-300">
              <span>Tạm tính:</span>
              <span className="font-semibold text-white">{formatCurrency(subtotal)}</span>
            </div>

            {couponDiscount > 0 && (
              <div className="flex justify-between text-pink-400">
                <span>Giảm giá:</span>
                <span className="font-semibold">-{formatCurrency(couponDiscount)}</span>
              </div>
            )}

            <div className="flex justify-between text-slate-300">
              <span>Phí giao hàng:</span>
              <span className="font-semibold text-white">
                {deliveryFee === 0 ? <span className="text-emerald-400">Miễn phí</span> : formatCurrency(deliveryFee)}
              </span>
            </div>

            <div className="flex justify-between text-base font-extrabold text-white border-t border-white/10 pt-3">
              <span>Tổng thanh toán:</span>
              <span className="text-[#38bdf8] text-xl font-display">{formatCurrency(finalTotal)}</span>
            </div>
          </div>

          <button
            onClick={() => navigate('/checkout', { state: { couponCode: couponDiscount > 0 ? couponCode : '' } })}
            className="w-full btn-pill-primary justify-center py-3 text-center"
          >
            Tiến hành đặt hàng <ArrowRight className="w-4 h-4 ml-1" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
