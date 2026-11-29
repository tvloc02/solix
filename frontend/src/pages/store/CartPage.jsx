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
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponMsg, setCouponMsg] = useState({ text: '', type: '' });
  const navigate = useNavigate();

  // Ngưỡng Freeship: 200,000 VND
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

  // Giỏ hàng trống
  if (cartItems.length === 0) {
    return (
      <div className="store-container-inner py-16">
        <div className="solix-breadcrumb">
          <Link to="/">Trang chủ</Link>
          <ChevronRight size={14} />
          <span>Giỏ hàng</span>
        </div>

        <div className="solix-card" style={{ maxWidth: '640px', margin: '40px auto', padding: '60px 30px', textAlign: 'center', border: '2px dashed #E8D2B4' }}>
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
            <ShoppingBag size={40} strokeWidth={1.8} />
          </div>
          <h2 style={{ fontSize: '24px', fontWeight: 900, color: '#731328', marginBottom: '10px', fontFamily: 'var(--font-display)' }}>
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
      {/* 1. Breadcrumb */}
      <div className="solix-breadcrumb">
        <Link to="/">Trang chủ</Link>
        <ChevronRight size={14} />
        <span>Giỏ hàng quà tặng</span>
      </div>

      {/* 2. Stepper Bar */}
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

      {/* 3. Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 900, color: '#731328', fontFamily: 'var(--font-display)', margin: 0 }}>
            Giỏ Hàng Của Bạn
          </h1>
          <span style={{
            background: '#FDEFD6',
            color: '#731328',
            fontWeight: 800,
            fontSize: '12px',
            padding: '3px 10px',
            borderRadius: '20px',
            border: '1px solid #E8D2B4'
          }}>
            {cartItems.reduce((sum, item) => sum + item.quantity, 0)} món quà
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
            padding: '6px 12px',
            borderRadius: '8px',
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = '#BE123C';
            e.currentTarget.style.background = '#FFF1F2';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = '#8C5963';
            e.currentTarget.style.background = 'none';
          }}
        >
          <Trash2 size={15} /> Xóa toàn bộ giỏ
        </button>
      </div>

      {/* 4. MAIN BỐ CỤC 2 CỘT RÕ RÀNG: DANH SÁCH BÊN TRÁI - TỔNG TIỀN & NÚT BÊN PHẢI */}
      <div className="solix-cart-grid">
        {/* ===================== CỘT BÊN TRÁI: DANH SÁCH MÓN QUÀ ===================== */}
        <div className="solix-cart-items-column">
          {cartItems.map((item) => {
            const itemImage = item.product?.images?.[0] || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=300&q=80';
            const lineTotal = item.price * item.quantity;

            return (
              <div
                key={`${item.product?._id}_${item.variantName}`}
                className="solix-cart-item-card"
              >
                {/* Thông tin sản phẩm */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, minWidth: 0 }}>
                  <img
                    src={itemImage}
                    alt={item.product?.name || 'Sản phẩm quà'}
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
                        lineHeight: 1.35
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = '#731328'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = '#2A1016'; }}
                    >
                      {item.product?.name || 'Món quà tặng cao cấp'}
                    </Link>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                      <span style={{
                        fontSize: '11px',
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

                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                      <span style={{ fontSize: '14px', fontWeight: 800, color: '#731328' }}>
                        {formatCurrency(item.price)}
                      </span>
                      <span style={{ fontSize: '11px', color: '#A07881' }}>/ món</span>
                    </div>
                  </div>
                </div>

                {/* Bộ điều khiển số lượng, Thành tiền & Nút xóa */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flexShrink: 0 }}>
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

                  <div style={{ minWidth: '105px', textAlign: 'right' }}>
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
                      transition: 'all 0.2s',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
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

          {/* Banner đóng gói quà sang trọng */}
          <div style={{
            background: '#FFFDF9',
            border: '1.5px solid #F3DCB7',
            borderRadius: '16px',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            boxShadow: '0 2px 10px rgba(115, 19, 40, 0.03)'
          }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#FDEFD6', color: '#731328', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Gift size={20} />
            </div>
            <div style={{ fontSize: '13px', color: '#4A2028', lineHeight: 1.5 }}>
              <strong style={{ color: '#731328' }}>Quy cách đóng gói Solix Gifts: </strong>
              Mọi set quà tặng đều được đóng gói tỉ mỉ trong hộp quà sơn mài/gỗ thượng hạng, thắt nơ lụa nhung đỏ và kèm theo thiệp chúc mừng năm mới.
            </div>
          </div>

          {/* Nút quay lại chọn quà */}
          <div style={{ display: 'flex', justifyContent: 'flex-start', paddingTop: '6px' }}>
            <Link to="/products" className="solix-btn-outline" style={{ fontSize: '13px', padding: '10px 20px' }}>
              <ArrowLeft size={15} /> Tiếp tục chọn thêm quà tặng
            </Link>
          </div>
        </div>

        {/* ===================== CỘT BÊN PHẢI: TỔNG TIỀN & NÚT THANH TOÁN ===================== */}
        <div className="solix-cart-summary-column">
          <div className="solix-card" style={{ padding: '24px' }}>
            {/* Header tóm tắt */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '14px', marginBottom: '16px', borderBottom: '1px solid #F3DCB7' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 900, color: '#731328', fontFamily: 'var(--font-display)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShoppingBag size={18} />
                <span>Tóm Tắt Đơn Hàng</span>
              </h3>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#8C5963' }}>
                {cartItems.reduce((sum, item) => sum + item.quantity, 0)} sản phẩm
              </span>
            </div>

            {/* Thanh tiến độ Freeship */}
            <div className="solix-freeship-bar">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700 }}>
                <span style={{ color: deliveryFee === 0 ? '#15803D' : '#731328', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Truck size={15} />
                  {deliveryFee === 0 ? 'Bạn được MIỄN PHÍ VẬN CHUYỂN' : `Freeship cho đơn từ ${formatCurrency(FREESHIP_THRESHOLD)}`}
                </span>
                <span style={{ color: '#8C5963' }}>{freeshipProgress}%</span>
              </div>
              <div className="solix-progress-track">
                <div className="solix-progress-fill" style={{ width: `${freeshipProgress}%` }} />
              </div>
              {amountNeededForFreeship > 0 && (
                <div style={{ fontSize: '11px', color: '#8C5963', marginTop: '6px' }}>
                  Mua thêm <strong style={{ color: '#731328' }}>{formatCurrency(amountNeededForFreeship)}</strong> để freeship toàn quốc!
                </div>
              )}
            </div>

            {/* Nhập mã giảm giá / Voucher */}
            <div style={{ marginBottom: '20px' }}>
              <label className="solix-label" style={{ marginBottom: '8px' }}>
                <Tag size={13} /> Mã Ưu Đãi / Voucher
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
                        Giảm: -{formatCurrency(appliedCoupon.discountAmount)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    style={{ background: 'none', border: 'none', color: '#DC2626', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer' }}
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
                    placeholder="Mã ưu đãi (VD: TET2026)"
                    className="solix-input"
                    style={{ textTransform: 'uppercase', padding: '10px 12px', fontSize: '12.5px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyCoupon()}
                    disabled={couponLoading}
                    className="solix-btn-primary"
                    style={{ padding: '10px 16px', fontSize: '12.5px', whiteSpace: 'nowrap' }}
                  >
                    {couponLoading ? '...' : 'Áp dụng'}
                  </button>
                </div>
              )}

              {/* Thông báo coupon */}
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

              {/* Gợi ý mã giảm giá nhanh */}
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

            {/* Chi tiết tính toán chi phí */}
            <div style={{ borderTop: '1px solid #F3DCB7', paddingTop: '16px', marginBottom: '22px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#6B4E54', marginBottom: '10px' }}>
                <span>Tạm tính tiền hàng:</span>
                <span style={{ fontWeight: 700, color: '#2A1016' }}>{formatCurrency(subtotal)}</span>
              </div>

              {discountAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#BE123C', marginBottom: '10px' }}>
                  <span>Chiết khấu Voucher:</span>
                  <span style={{ fontWeight: 800 }}>-{formatCurrency(discountAmount)}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#6B4E54', marginBottom: '14px' }}>
                <span>Phí giao quà tận nơi:</span>
                <span style={{ fontWeight: 700, color: deliveryFee === 0 ? '#15803D' : '#2A1016' }}>
                  {deliveryFee === 0 ? 'Miễn phí' : formatCurrency(deliveryFee)}
                </span>
              </div>

              {/* Dòng Tổng tiền thanh toán */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                borderTop: '1.5px dashed #E8D2B4',
                paddingTop: '16px'
              }}>
                <div>
                  <span style={{ fontSize: '14px', fontWeight: 800, color: '#2A1016', display: 'block' }}>
                    Tổng Thanh Toán:
                  </span>
                  <span style={{ fontSize: '11px', color: '#A07881' }}>(Đã gồm VAT & Hộp quà VIP)</span>
                </div>
                <div style={{ fontSize: '26px', fontWeight: 900, color: '#731328', fontFamily: 'var(--font-display)' }}>
                  {formatCurrency(finalTotal)}
                </div>
              </div>
            </div>

            {/* MỘT NÚT DUY NHẤT TO, SANG TRỌNG ĐỂ TIẾN HÀNH THANH TOÁN */}
            <button
              type="button"
              onClick={() => navigate('/checkout', {
                state: {
                  couponCode: appliedCoupon ? appliedCoupon.code : '',
                  discountAmount
                }
              })}
              className="solix-btn-primary"
              style={{
                width: '100%',
                padding: '16px 22px',
                fontSize: '15.5px',
                fontWeight: 800,
                letterSpacing: '0.3px',
                borderRadius: '16px',
                boxShadow: '0 6px 20px rgba(115, 19, 40, 0.3)'
              }}
            >
              <span>Tiến Hành Đặt Hàng & Thanh Toán</span>
              <ArrowRight size={18} strokeWidth={2.5} />
            </button>

            {/* Các cam kết chất lượng của Solix */}
            <div style={{ marginTop: '22px', paddingTop: '18px', borderTop: '1px solid #F3DCB7' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11.5px', color: '#6B4E54', marginBottom: '8px' }}>
                <ShieldCheck size={16} style={{ color: '#731328', flexShrink: 0 }} />
                <span>100% quà tặng chính hãng, xuất xứ rõ ràng</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11.5px', color: '#6B4E54', marginBottom: '8px' }}>
                <Truck size={16} style={{ color: '#731328', flexShrink: 0 }} />
                <span>Giao hỏa tốc 2 giờ tại Hà Nội & TP. Hồ Chí Minh</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11.5px', color: '#6B4E54' }}>
                <Gift size={16} style={{ color: '#731328', flexShrink: 0 }} />
                <span>Miễn phí in thiệp chúc Tết & thắt nơ lụa cao cấp</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;