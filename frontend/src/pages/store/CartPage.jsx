import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trash2, Plus, Minus, ArrowRight, ShoppingBag, Tag,
  Gift, ShieldCheck, Truck, Check, Sparkles, AlertCircle,
  ChevronRight, ArrowLeft
} from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import { formatCurrency } from '../../utils/formatCurrency';
import { orderApi } from '../../api/order.api';

const QUICK_COUPONS = [
  { code: 'TET2026', desc: 'Giảm 10% đơn Tết' },
  { code: 'FREESHIP', desc: 'Miễn phí giao hàng' },
  { code: 'SOLIX50', desc: 'Giảm ngay 50.000₫' }
];

const CartPage = () => {
  const { cartItems, updateQuantity, removeFromCart, clearCart, subtotal } = useCart();
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null); // { code, discountAmount }
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponMsg, setCouponMsg] = useState({ text: '', type: '' });
  const navigate = useNavigate();

  // Ngưỡng Freeship: 200,000 VND (đồng bộ theo backend order.service)
  const FREESHIP_THRESHOLD = 200000;
  const deliveryFee = subtotal >= FREESHIP_THRESHOLD ? 0 : 15000;
  const freeshipProgress = Math.min(100, Math.round((subtotal / FREESHIP_THRESHOLD) * 100));
  const amountNeededForFreeship = Math.max(0, FREESHIP_THRESHOLD - subtotal);

  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const finalTotal = Math.max(0, subtotal - discountAmount + deliveryFee);

  const handleApplyCoupon = async (codeToApply) => {
    const code = (codeToApply || couponCode).trim().toUpperCase();
    if (!code) {
      setCouponMsg({ text: 'Vui lòng nhập mã giảm giá', type: 'error' });
      return;
    }
    setCouponLoading(true);
    setCouponMsg({ text: '', type: '' });
    try {
      const res = await orderApi.checkCoupon(code, subtotal);
      const discount = res.data?.discountAmount || 0;
      setAppliedCoupon({ code, discountAmount: discount });
      setCouponCode(code);
      setCouponMsg({
        text: `Đã áp dụng mã "${code}" thành công! Giảm ${formatCurrency(discount)}`,
        type: 'success'
      });
    } catch (err) {
      setAppliedCoupon(null);
      setCouponMsg({
        text: err.response?.data?.message || err.message || 'Mã ưu đãi không hợp lệ hoặc không đủ điều kiện',
        type: 'error'
      });
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponMsg({ text: 'Đã hủy áp dụng mã giảm giá', type: 'info' });
  };

  if (cartItems.length === 0) {
    return (
      <div className="store-container-inner py-16">
        {/* Breadcrumb */}
        <div className="solix-breadcrumb">
          <Link to="/">Trang chủ</Link>
          <ChevronRight size={14} />
          <span>Giỏ hàng</span>
        </div>

        <div className="solix-card max-w-2xl mx-auto py-16 px-8 text-center" style={{ border: '2px dashed #E8D2B4' }}>
          <div style={{
            width: '84px',
            height: '84px',
            borderRadius: '50%',
            background: '#FFF4E5',
            border: '2px solid #F3DCB7',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
            color: '#731328'
          }}>
            <ShoppingBag size={42} strokeWidth={1.75} />
          </div>
          <h2 style={{ fontSize: '24px', fontWeight: 900, color: '#731328', marginBottom: '8px', fontFamily: 'var(--font-display)' }}>
            Giỏ Hàng Quà Tặng Đang Trống
          </h2>
          <p style={{ fontSize: '14px', color: '#6B4E54', maxWidth: '460px', margin: '0 auto 28px', lineHeight: 1.6 }}>
            Bạn chưa chọn món quà nào. Khám phá ngay các bộ sưu tập giỏ quà Tết, hộp quà tất niên và rượu vang thượng hạng từ Solix Gifts!
          </p>
          <Link to="/products" className="solix-btn-primary" style={{ padding: '14px 32px' }}>
            <Sparkles size={17} /> Khám Phá Bộ Sưu Tập Quà Tặng
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="store-container-inner store-page-spacing">
      {/* Breadcrumb */}
      <div className="solix-breadcrumb">
        <Link to="/">Trang chủ</Link>
        <ChevronRight size={14} />
        <span>Giỏ hàng quà tặng</span>
      </div>

      {/* Stepper Bar */}
      <div className="solix-stepper">
        <div className="solix-step-item active">
          <span className="solix-step-num">1</span>
          <span>1. Giỏ Hàng Quà Tặng</span>
        </div>
        <span className="solix-step-arrow">→</span>
        <div className="solix-step-item">
          <span className="solix-step-num">2</span>
          <span>2. Đặt Hàng & Thanh Toán</span>
        </div>
        <span className="solix-step-arrow">→</span>
        <div className="solix-step-item">
          <span className="solix-step-num">3</span>
          <span>3. Hoàn Tất Đơn Hàng</span>
        </div>
      </div>

      {/* Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#731328', fontFamily: 'var(--font-display)', margin: 0 }}>
            Giỏ Hàng Của Bạn
          </h1>
          <span style={{
            background: '#FDEFD6',
            color: '#731328',
            fontWeight: 800,
            fontSize: '12px',
            padding: '4px 10px',
            borderRadius: '20px',
            border: '1px solid #E8D2B4'
          }}>
            {cartItems.reduce((sum, item) => sum + item.quantity, 0)} món
          </span>
        </div>
        <button
          onClick={clearCart}
          style={{
            background: 'none',
            border: 'none',
            color: '#8C5963',
            fontSize: '13px',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            cursor: 'pointer',
            padding: '6px 10px',
            borderRadius: '8px',
            transition: 'color 0.2s'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.color = '#BE123C'; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = '#8C5963'; }}
        >
          <Trash2 size={15} /> Xóa toàn bộ giỏ
        </button>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Cart items list */}
        <div className="lg:col-span-2 space-y-4">
          {cartItems.map((item) => {
            const itemImage = item.product?.images?.[0] || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=300&q=80';
            const lineTotal = item.price * item.quantity;

            return (
              <div
                key={`${item.product?._id}_${item.variantName}`}
                className="solix-card"
                style={{ padding: '18px 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '18px' }}
              >
                {/* Item Details */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, minWidth: 0 }}>
                  <img
                    src={itemImage}
                    alt={item.product?.name || 'Sản phẩm'}
                    style={{
                      width: '76px',
                      height: '76px',
                      borderRadius: '14px',
                      objectFit: 'cover',
                      border: '1.5px solid #F3DCB7',
                      background: '#FFF9ED',
                      flexShrink: 0
                    }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <Link
                      to={`/products/${item.product?.slug || item.product?._id}`}
                      style={{
                        fontSize: '15px',
                        fontWeight: 800,
                        color: '#2A1016',
                        display: 'block',
                        marginBottom: '4px',
                        textDecoration: 'none',
                        lineHeight: 1.3
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = '#731328'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = '#2A1016'; }}
                    >
                      {item.product?.name || 'Món quà tặng cao cấp'}
                    </Link>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                      <span style={{
                        fontSize: '11.5px',
                        fontWeight: 700,
                        background: '#FFF5E6',
                        color: '#92540C',
                        padding: '2px 8px',
                        borderRadius: '6px',
                        border: '1px solid #F3DCB7'
                      }}>
                        Phân loại: {item.variantName || 'Tiêu chuẩn'}
                      </span>
                      {item.note && (
                        <span style={{ fontSize: '11px', color: '#8C5963', fontStyle: 'italic' }}>
                          "{item.note}"
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                      <span style={{ fontSize: '14px', fontWeight: 800, color: '#731328' }}>
                        {formatCurrency(item.price)}
                      </span>
                      <span style={{ fontSize: '11px', color: '#A07881' }}>/ món</span>
                    </div>
                  </div>
                </div>

                {/* Quantity Controls & Line Total */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexShrink: 0 }}>
                  <div className="solix-qty-wrapper">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.product._id, item.variantName, item.quantity - 1)}
                      className="solix-qty-btn"
                      title="Giảm số lượng"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="solix-qty-value">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.product._id, item.variantName, item.quantity + 1)}
                      className="solix-qty-btn"
                      title="Tăng số lượng"
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <div style={{ minWidth: '100px', textAlign: 'right' }}>
                    <div style={{ fontSize: '16px', fontWeight: 900, color: '#731328', fontFamily: 'var(--font-display)' }}>
                      {formatCurrency(lineTotal)}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.product._id, item.variantName)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#A07881',
                      cursor: 'pointer',
                      padding: '8px',
                      borderRadius: '8px',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = '#BE123C';
                      e.currentTarget.style.background = '#FFF1F2';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = '#A07881';
                      e.currentTarget.style.background = 'none';
                    }}
                    title="Xóa món quà này"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}

          {/* Quick Gift Packaging Note banner */}
          <div className="solix-card" style={{ background: '#FFFBF3', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
            <Gift size={24} style={{ color: '#731328', flexShrink: 0 }} />
            <div style={{ fontSize: '13px', color: '#4A2028', lineHeight: 1.5 }}>
              <strong style={{ color: '#731328' }}>Quà tặng Solix Gifts: </strong>
              Mọi đơn hàng đều được đóng gói tỉ mỉ trong hộp quà thượng hạng, thắt nơ nhung đỏ và kèm theo thiệp chúc mừng năm mới trao tay.
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-start', paddingTop: '8px' }}>
            <Link to="/products" className="solix-btn-outline" style={{ fontSize: '13px', padding: '10px 18px' }}>
              <ArrowLeft size={15} /> Tiếp tục chọn thêm quà
            </Link>
          </div>
        </div>

        {/* Right Column: Order Summary & Checkout */}
        <div>
          <div className="solix-card sticky top-24" style={{ padding: '24px' }}>
            <h3 style={{
              fontSize: '18px',
              fontWeight: 900,
              color: '#731328',
              marginBottom: '16px',
              fontFamily: 'var(--font-display)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <span>Tóm Tắt Đơn Hàng</span>
              <Gift size={18} style={{ color: '#731328' }} />
            </h3>

            {/* Smart Freeship Progress Bar */}
            <div className="solix-freeship-bar">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700 }}>
                <span style={{ color: deliveryFee === 0 ? '#15803D' : '#731328', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Truck size={15} />
                  {deliveryFee === 0 ? 'Chúc mừng! Bạn được MIỄN PHÍ GIAO HÀNG' : `Freeship cho đơn từ ${formatCurrency(FREESHIP_THRESHOLD)}`}
                </span>
                <span style={{ color: '#8C5963' }}>{freeshipProgress}%</span>
              </div>
              <div className="solix-progress-track">
                <div className="solix-progress-fill" style={{ width: `${freeshipProgress}%` }} />
              </div>
              {amountNeededForFreeship > 0 && (
                <div style={{ fontSize: '11px', color: '#8C5963', marginTop: '6px' }}>
                  Mua thêm <strong style={{ color: '#731328' }}>{formatCurrency(amountNeededForFreeship)}</strong> để nhận Freeship toàn quốc!
                </div>
              )}
            </div>

            {/* Coupon / Voucher Section */}
            <div style={{ marginBottom: '20px' }}>
              <label className="solix-label" style={{ marginBottom: '8px' }}>
                <Tag size={13} /> Mã Giảm Giá & Voucher
              </label>

              {appliedCoupon ? (
                <div style={{
                  background: '#F0FDF4',
                  border: '1.5px solid #86EFAC',
                  borderRadius: '12px',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '10px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#16A34A', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Check size={13} strokeWidth={3} />
                    </div>
                    <div>
                      <span style={{ fontWeight: 800, color: '#166534', fontSize: '13px' }}>{appliedCoupon.code}</span>
                      <span style={{ fontSize: '11px', color: '#15803D', display: 'block' }}>
                        Tiết kiệm: -{formatCurrency(appliedCoupon.discountAmount)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    style={{ background: 'none', border: 'none', color: '#DC2626', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Gỡ bỏ
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleApplyCoupon(); }}
                    placeholder="Nhập mã (VD: TET2026)"
                    className="solix-input"
                    style={{ textTransform: 'uppercase', padding: '9px 12px', fontSize: '12.5px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyCoupon()}
                    disabled={couponLoading}
                    className="solix-btn-primary"
                    style={{ padding: '9px 16px', fontSize: '12.5px', whiteSpace: 'nowrap' }}
                  >
                    {couponLoading ? '...' : 'Áp dụng'}
                  </button>
                </div>
              )}

              {/* Coupon message alert */}
              {couponMsg.text && (
                <div style={{
                  fontSize: '11.5px',
                  fontWeight: 600,
                  marginBottom: '10px',
                  color: couponMsg.type === 'success' ? '#15803D' : couponMsg.type === 'info' ? '#0369A1' : '#BE123C'
                }}>
                  {couponMsg.text}
                </div>
              )}

              {/* Quick Coupon Tags */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {QUICK_COUPONS.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      setCouponCode(c.code);
                      handleApplyCoupon(c.code);
                    }}
                    className="solix-promo-tag"
                    title={c.desc}
                  >
                    <Sparkles size={11} />
                    <span>{c.code}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Price Calculations */}
            <div style={{ borderTop: '1px solid #F3DCB7', paddingTop: '16px', marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#6B4E54', marginBottom: '10px' }}>
                <span>Tạm tính hàng hóa:</span>
                <span style={{ fontWeight: 700, color: '#2A1016' }}>{formatCurrency(subtotal)}</span>
              </div>

              {discountAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#BE123C', marginBottom: '10px' }}>
                  <span>Ưu đãi voucher ({appliedCoupon?.code}):</span>
                  <span style={{ fontWeight: 800 }}>-{formatCurrency(discountAmount)}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#6B4E54', marginBottom: '14px' }}>
                <span>Phí giao hàng:</span>
                <span style={{ fontWeight: 700, color: deliveryFee === 0 ? '#15803D' : '#2A1016' }}>
                  {deliveryFee === 0 ? 'Miễn phí giao hàng' : formatCurrency(deliveryFee)}
                </span>
              </div>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                borderTop: '1.5px dashed #E8D2B4',
                paddingTop: '14px'
              }}>
                <div>
                  <span style={{ fontSize: '14px', fontWeight: 800, color: '#2A1016', display: 'block' }}>Tổng thanh toán:</span>
                  <span style={{ fontSize: '11px', color: '#A07881' }}>(Đã bao gồm VAT & Hộp quà)</span>
                </div>
                <div style={{ fontSize: '24px', fontWeight: 900, color: '#731328', fontFamily: 'var(--font-display)' }}>
                  {formatCurrency(finalTotal)}
                </div>
              </div>
            </div>

            {/* Checkout Button */}
            <button
              type="button"
              onClick={() => navigate('/checkout', {
                state: {
                  couponCode: appliedCoupon ? appliedCoupon.code : '',
                  discountAmount
                }
              })}
              className="solix-btn-primary"
              style={{ width: '100%', padding: '15px 20px', fontSize: '15px' }}
            >
              Tiến Hành Đặt Hàng <ArrowRight size={17} />
            </button>

            {/* Quality Commitments */}
            <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #F3DCB7' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11.5px', color: '#6B4E54', marginBottom: '8px' }}>
                <ShieldCheck size={16} style={{ color: '#731328', flexShrink: 0 }} />
                <span>100% quà tặng chính hãng, nguồn gốc rõ ràng</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11.5px', color: '#6B4E54', marginBottom: '8px' }}>
                <Truck size={16} style={{ color: '#731328', flexShrink: 0 }} />
                <span>Giao hàng hỏa tốc trong 2 giờ tại Hà Nội & TP.HCM</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11.5px', color: '#6B4E54' }}>
                <Gift size={16} style={{ color: '#731328', flexShrink: 0 }} />
                <span>Tặng kèm thiệp chúc mừng và nơ lụa nhung sang trọng</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
