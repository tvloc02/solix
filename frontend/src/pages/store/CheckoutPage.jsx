import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useCart } from '../../hooks/useCart';
import { useAuth } from '../../hooks/useAuth';
import { orderApi } from '../../api/order.api';
import { formatCurrency } from '../../utils/formatCurrency';
import {
  CheckCircle2, ShieldCheck, Truck, CreditCard, Banknote,
  QrCode, Gift, FileText, ChevronRight, User, Phone, MapPin,
  Sparkles, AlertCircle, ArrowLeft, Building, HelpCircle
} from 'lucide-react';
import {
  PROVINCE_NAMES,
  getDistrictsByProvince,
  getWardsByDistrict
} from '../../utils/vietnamLocations';

const CheckoutPage = () => {
  const { cartItems, subtotal, clearCart } = useCart();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const couponCode = location.state?.couponCode || '';
  const passedDiscount = location.state?.discountAmount || 0;

  // Lấy danh sách địa chỉ đã lưu từ CSDL (user.addresses) hoặc local cache
  const savedAddresses = (user?.addresses && user.addresses.length > 0)
    ? user.addresses
    : (() => {
        try {
          const saved = localStorage.getItem('solix_saved_addresses');
          return saved ? JSON.parse(saved) : [];
        } catch {
          return [];
        }
      })();

  const defaultProv = 'Hà Nội';
  const initialDistricts = getDistrictsByProvince(defaultProv);
  const initialWards = getWardsByDistrict(defaultProv, initialDistricts[0]);

  const [form, setForm] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    province: defaultProv,
    district: initialDistricts[0] || 'Quận Hoàn Kiếm',
    ward: initialWards[0] || 'Phường Tràng Tiền',
    streetAddress: user?.address || '',
    note: '',
    greetingMessage: '' // Lời chúc mừng năm mới ghi vào thiệp tặng
  });

  const handleProvinceSelect = (prov) => {
    const districts = getDistrictsByProvince(prov);
    const firstDist = districts[0] || '';
    const wards = getWardsByDistrict(prov, firstDist);
    setForm(prev => ({
      ...prev,
      province: prov,
      district: firstDist,
      ward: wards[0] || ''
    }));
  };

  const handleDistrictSelect = (dist) => {
    const wards = getWardsByDistrict(form.province, dist);
    setForm(prev => ({
      ...prev,
      district: dist,
      ward: wards[0] || ''
    }));
  };

  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [needVatInvoice, setNeedVatInvoice] = useState(false);
  const [vatInfo, setVatInfo] = useState({
    companyName: '',
    taxCode: '',
    companyAddress: '',
    companyEmail: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [orderSuccess, setOrderSuccess] = useState(null);

  // Tính toán chi phí
  const FREESHIP_THRESHOLD = 200000;
  const deliveryFee = subtotal >= FREESHIP_THRESHOLD ? 0 : 15000;
  const discount = passedDiscount > 0
    ? passedDiscount
    : (couponCode === 'TET2026'
      ? Math.min(300000, Math.round(subtotal * 0.1))
      : (couponCode === 'FREESHIP'
        ? deliveryFee
        : (couponCode === 'SOLIX50' ? Math.min(50000, subtotal) : 0)));

  const finalAmount = Math.max(0, subtotal - discount + deliveryFee);

  // Nếu giỏ hàng trống và chưa tạo đơn thành công, điều hướng về giỏ hàng
  useEffect(() => {
    if (cartItems.length === 0 && !orderSuccess) {
      navigate('/cart');
    }
  }, [cartItems, orderSuccess, navigate]);

  const handleSelectSavedAddress = (savedAddr) => {
    setForm(prev => ({
      ...prev,
      fullName: savedAddr.recipientName || prev.fullName,
      phone: savedAddr.phone || prev.phone,
      province: savedAddr.province || prev.province,
      district: savedAddr.district || prev.district,
      ward: savedAddr.ward || prev.ward,
      streetAddress: savedAddr.streetAddress || savedAddr.fullAddress || prev.streetAddress
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim()) {
      setError('Vui lòng nhập họ tên và số điện thoại người nhận.');
      return;
    }

    const fullShippingAddress = [
      form.streetAddress,
      form.ward,
      form.district,
      form.province
    ].filter(Boolean).join(', ');

    if (!fullShippingAddress.trim()) {
      setError('Vui lòng điền thông tin địa chỉ nhận hàng.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const fullNote = [
        form.note ? `Ghi chú giao hàng: ${form.note}` : '',
        form.greetingMessage ? `Thiệp mừng năm mới: "${form.greetingMessage}"` : '',
        needVatInvoice && vatInfo.taxCode ? `VAT: ${vatInfo.companyName} (MST: ${vatInfo.taxCode})` : ''
      ].filter(Boolean).join(' | ');

      const payload = {
        customerInfo: {
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          address: fullShippingAddress,
          note: fullNote
        },
        items: cartItems.map(item => ({
          product: item.product._id,
          variantName: item.variantName || 'Tiêu chuẩn',
          quantity: item.quantity
        })),
        paymentMethod,
        couponCode
      };

      const res = await orderApi.createOrder(payload);
      setOrderSuccess(res.data);
      clearCart();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Không thể tạo đơn hàng, vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  // MÀN HÌNH ĐẶT HÀNG THÀNH CÔNG (ORDER SUCCESS)
  if (orderSuccess) {
    return (
      <div className="store-container-inner store-page-spacing">
        <div className="solix-card max-w-3xl mx-auto py-12 px-8 text-center" style={{ border: '2px solid #F3DCB7', boxShadow: '0 12px 40px rgba(115,19,40,0.08)' }}>
          <div style={{
            width: '88px',
            height: '88px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #731328 0%, #8C1A33 100%)',
            color: '#FDEFD6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
            boxShadow: '0 8px 24px rgba(115,19,40,0.3)',
            border: '3px solid #FDEFD6'
          }}>
            <CheckCircle2 size={46} strokeWidth={2.2} />
          </div>

          <span style={{
            fontSize: '12px',
            fontWeight: 800,
            color: '#B45309',
            background: '#FEF3C7',
            padding: '4px 14px',
            borderRadius: '20px',
            border: '1px solid #FDE68A',
            display: 'inline-block',
            marginBottom: '12px'
          }}>
            XÁC NHẬN ĐƠN HÀNG THÀNH CÔNG
          </span>

          <h1 style={{ fontSize: '28px', fontWeight: 900, color: '#731328', fontFamily: 'var(--font-display)', marginBottom: '10px' }}>
            Cảm Ơn Quý Khách Đã Lựa Chọn Solix Gifts!
          </h1>

          <p style={{ fontSize: '14.5px', color: '#6B4E54', maxWidth: '580px', margin: '0 auto 24px', lineHeight: 1.6 }}>
            Đơn hàng của bạn đã được tiếp nhận thành công. Chuyên viên chuẩn bị quà tặng của Solix Gifts đang tiến hành đóng gói trang trọng và kiểm tra tỉ mỉ trước khi bàn giao giao nhận.
          </p>

          {/* Chi tiết đơn hàng tóm tắt */}
          <div style={{
            background: '#FFFDF9',
            border: '1.5px solid #F3DCB7',
            borderRadius: '16px',
            padding: '20px 24px',
            maxWidth: '540px',
            margin: '0 auto 28px',
            textAlign: 'left'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '10px', borderBottom: '1px solid #F3DCB7', fontSize: '13.5px' }}>
              <span style={{ color: '#8C5963' }}>Mã đơn hàng:</span>
              <strong style={{ color: '#731328', fontFamily: 'monospace', fontSize: '15px' }}>#{orderSuccess.orderCode}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #F3DCB7', fontSize: '13.5px' }}>
              <span style={{ color: '#8C5963' }}>Người nhận:</span>
              <strong style={{ color: '#2A1016' }}>{orderSuccess.customerInfo?.fullName} ({orderSuccess.customerInfo?.phone})</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #F3DCB7', fontSize: '13.5px' }}>
              <span style={{ color: '#8C5963' }}>Địa chỉ giao hàng:</span>
              <span style={{ color: '#2A1016', textAlign: 'right', maxWidth: '65%' }}>{orderSuccess.customerInfo?.address}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #F3DCB7', fontSize: '13.5px' }}>
              <span style={{ color: '#8C5963' }}>Hình thức thanh toán:</span>
              <strong style={{ color: '#731328' }}>
                {orderSuccess.paymentMethod === 'COD' ? 'Tiền mặt khi nhận hàng (COD)' : orderSuccess.paymentMethod === 'BANKING' ? 'Chuyển khoản VietQR 24/7' : 'Ví điện tử MoMo'}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '12px', fontSize: '15px' }}>
              <span style={{ color: '#2A1016', fontWeight: 800 }}>Tổng tiền cần thanh toán:</span>
              <strong style={{ color: '#731328', fontSize: '20px', fontFamily: 'var(--font-display)' }}>
                {formatCurrency(orderSuccess.finalAmount)}
              </strong>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <Link to={`/orders/${orderSuccess._id}`} className="solix-btn-primary" style={{ padding: '14px 28px' }}>
              <FileText size={17} /> Theo Dõi Tiến Độ Đơn Hàng
            </Link>
            <Link to="/" className="solix-btn-outline" style={{ padding: '13px 26px' }}>
              Về Trang Chủ Mua Thêm
            </Link>
          </div>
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
        <Link to="/cart">Giỏ hàng</Link>
        <ChevronRight size={14} />
        <span>Xác nhận đặt hàng & Thanh toán</span>
      </div>

      {/* Stepper Bar */}
      <div className="solix-stepper">
        <div className="solix-step-item done">
          <span className="solix-step-num">✓</span>
          <span>1. Giỏ Hàng Quà Tặng</span>
        </div>
        <span className="solix-step-arrow">→</span>
        <div className="solix-step-item active">
          <span className="solix-step-num">2</span>
          <span>2. Đặt Hàng & Thanh Toán</span>
        </div>
        <span className="solix-step-arrow">→</span>
        <div className="solix-step-item">
          <span className="solix-step-num">3</span>
          <span>3. Hoàn Tất Đơn Hàng</span>
        </div>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#731328', fontFamily: 'var(--font-display)', margin: '0 0 6px' }}>
          Xác Nhận Đặt Quà Tặng
        </h1>
        <p style={{ fontSize: '13.5px', color: '#6B4E54', margin: 0 }}>
          Vui lòng điền thông tin người nhận và lựa chọn phương thức thanh toán thuận tiện nhất.
        </p>
      </div>

      {error && (
        <div style={{
          background: '#FFF1F2',
          border: '1.5px solid #FECDD3',
          borderRadius: '14px',
          padding: '14px 18px',
          color: '#BE123C',
          fontSize: '13.5px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '24px'
        }}>
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Form Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* KHỐI 1: THÔNG TIN GIAO HÀNG */}
          <div className="solix-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', borderBottom: '1px solid #F3DCB7', paddingBottom: '12px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 900, color: '#731328', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Truck size={19} /> Thông Tin Giao Nhận Quà Tặng
              </h3>
              {user && (
                <span style={{ fontSize: '12px', color: '#15803D', background: '#DCFCE7', padding: '3px 10px', borderRadius: '20px', fontWeight: 700 }}>
                  Tài khoản: {user.name}
                </span>
              )}
            </div>

            {/* Quick Address Picker (nếu user có địa chỉ đã lưu) */}
            {savedAddresses.length > 0 && (
              <div style={{ background: '#FFF9ED', border: '1px solid #E8D2B4', borderRadius: '12px', padding: '12px 16px', marginBottom: '18px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#731328', display: 'block', marginBottom: '8px' }}>
                  Gợi ý địa chỉ đã lưu trong sổ địa chỉ của bạn:
                </span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {savedAddresses.map((addr, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectSavedAddress(addr)}
                      className="solix-btn-secondary"
                      style={{ fontSize: '11.5px', padding: '5px 12px' }}
                    >
                      <MapPin size={12} /> {addr.label || `Địa chỉ ${idx + 1}`}: {addr.streetAddress?.slice(0, 30)}...
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="solix-field-group">
                <label className="solix-label">
                  <User size={13} /> Họ và tên người nhận quà *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Nguyễn Văn An"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="solix-input"
                />
              </div>

              <div className="solix-field-group">
                <label className="solix-label">
                  <Phone size={13} /> Số điện thoại người nhận *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="Ví dụ: 0912 345 678"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="solix-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="solix-field-group">
                <label className="solix-label">Tỉnh / Thành phố *</label>
                <select
                  value={form.province}
                  onChange={(e) => handleProvinceSelect(e.target.value)}
                  className="solix-select"
                >
                  {PROVINCE_NAMES.map((prov) => (
                    <option key={prov} value={prov}>{prov}</option>
                  ))}
                </select>
              </div>

              <div className="solix-field-group">
                <label className="solix-label">Quận / Huyện *</label>
                <select
                  value={form.district}
                  onChange={(e) => handleDistrictSelect(e.target.value)}
                  className="solix-select"
                >
                  {getDistrictsByProvince(form.province).map((dist) => (
                    <option key={dist} value={dist}>{dist}</option>
                  ))}
                </select>
              </div>

              <div className="solix-field-group">
                <label className="solix-label">Phường / Xã</label>
                <select
                  value={form.ward}
                  onChange={(e) => setForm({ ...form, ward: e.target.value })}
                  className="solix-select"
                >
                  {getWardsByDistrict(form.province, form.district).map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="solix-field-group">
              <label className="solix-label">
                <MapPin size={13} /> Địa chỉ số nhà / tên đường chi tiết *
              </label>
              <input
                type="text"
                required
                placeholder="Số nhà, tên ngõ/đường, tòa nhà, chung cư..."
                value={form.streetAddress}
                onChange={(e) => setForm({ ...form, streetAddress: e.target.value })}
                className="solix-input"
              />
            </div>

            {/* Thiệp chúc mừng năm mới trao tay */}
            <div className="solix-field-group">
              <label className="solix-label">
                <Gift size={13} /> Lời chúc mừng in trên thiệp quà Tết (Miễn phí)
              </label>
              <input
                type="text"
                placeholder="VD: Chúc mừng năm mới Ất Tỵ 2026 - Vạn sự như ý, An khang thịnh vượng!"
                value={form.greetingMessage}
                onChange={(e) => setForm({ ...form, greetingMessage: e.target.value })}
                className="solix-input"
              />
            </div>

            <div className="solix-field-group">
              <label className="solix-label">Ghi chú vận chuyển (nếu có)</label>
              <textarea
                rows={2}
                placeholder="VD: Giao trong giờ hành chính, gọi điện trước khi tới 15 phút..."
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                className="solix-textarea"
              />
            </div>

            {/* Toggle Xuất hóa đơn VAT */}
            <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid #F3DCB7' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '13.5px', fontWeight: 700, color: '#731328' }}>
                <input
                  type="checkbox"
                  checked={needVatInvoice}
                  onChange={(e) => setNeedVatInvoice(e.target.checked)}
                  style={{ width: '16px', height: '16px', accentColor: '#731328' }}
                />
                <Building size={16} /> Xuất hóa đơn đỏ VAT điện tử cho Công ty / Doanh nghiệp
              </label>

              {needVatInvoice && (
                <div style={{ marginTop: '14px', background: '#FFF9ED', border: '1px solid #E8D2B4', borderRadius: '14px', padding: '16px' }} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="solix-field-group" style={{ margin: 0 }}>
                    <label className="solix-label">Tên công ty / Doanh nghiệp</label>
                    <input
                      type="text"
                      placeholder="Công ty TNHH Solix Gifts"
                      value={vatInfo.companyName}
                      onChange={(e) => setVatInfo({ ...vatInfo, companyName: e.target.value })}
                      className="solix-input"
                    />
                  </div>
                  <div className="solix-field-group" style={{ margin: 0 }}>
                    <label className="solix-label">Mã số thuế (MST)</label>
                    <input
                      type="text"
                      placeholder="0109888888"
                      value={vatInfo.taxCode}
                      onChange={(e) => setVatInfo({ ...vatInfo, taxCode: e.target.value })}
                      className="solix-input"
                    />
                  </div>
                  <div className="solix-field-group md:col-span-2" style={{ margin: 0 }}>
                    <label className="solix-label">Địa chỉ đăng ký kinh doanh</label>
                    <input
                      type="text"
                      placeholder="Số 88 Phố Huế, Hoàn Kiếm, Hà Nội"
                      value={vatInfo.companyAddress}
                      onChange={(e) => setVatInfo({ ...vatInfo, companyAddress: e.target.value })}
                      className="solix-input"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* KHỐI 2: PHƯƠNG THỨC THANH TOÁN */}
          <div className="solix-card">
            <h3 style={{ fontSize: '17px', fontWeight: 900, color: '#731328', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid #F3DCB7', paddingBottom: '12px' }}>
              <CreditCard size={19} /> Chọn Phương Thức Thanh Toán
            </h3>

            <div className="space-y-3">
              {/* Option 1: COD */}
              <div
                onClick={() => setPaymentMethod('COD')}
                className={`solix-payment-option ${paymentMethod === 'COD' ? 'active' : ''}`}
              >
                <div className="solix-payment-radio">
                  {paymentMethod === 'COD' && <div className="solix-payment-radio-dot" />}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Banknote size={18} style={{ color: '#731328' }} />
                    <strong style={{ fontSize: '14.5px', color: '#2A1016' }}>Thanh toán khi nhận hàng (COD)</strong>
                  </div>
                  <p style={{ fontSize: '12.5px', color: '#6B4E54', margin: '4px 0 0' }}>
                    Nhận set quà tận tay, mở niêm phong kiểm tra trước khi thanh toán tiền mặt cho shipper.
                  </p>
                </div>
              </div>

              {/* Option 2: VietQR Banking */}
              <div
                onClick={() => setPaymentMethod('BANKING')}
                className={`solix-payment-option ${paymentMethod === 'BANKING' ? 'active' : ''}`}
              >
                <div className="solix-payment-radio">
                  {paymentMethod === 'BANKING' && <div className="solix-payment-radio-dot" />}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <QrCode size={18} style={{ color: '#731328' }} />
                    <strong style={{ fontSize: '14.5px', color: '#2A1016' }}>Chuyển khoản Ngân hàng (VietQR 24/7)</strong>
                    <span style={{ fontSize: '11px', background: '#DCFCE7', color: '#15803D', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
                      Khuyên Dùng
                    </span>
                  </div>
                  <p style={{ fontSize: '12.5px', color: '#6B4E54', margin: '4px 0 0' }}>
                    Quét mã QR tự động điền số tiền và nội dung qua ứng dụng ngân hàng, xác nhận tức thì.
                  </p>

                  {/* Chi tiết tài khoản ngân hàng nếu chọn Banking */}
                  {paymentMethod === 'BANKING' && (
                    <div style={{ marginTop: '12px', background: '#FFFFFF', border: '1px solid #E8D2B4', borderRadius: '12px', padding: '14px 16px' }}>
                      <div style={{ fontSize: '12px', color: '#731328', fontWeight: 800, marginBottom: '6px' }}>
                        THÔNG TIN TÀI KHOẢN NGÂN HÀNG SOLIX GIFTS:
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[12px] text-[#4A2028]">
                        <div>Ngân hàng: <strong>MBBank (Quân Đội)</strong></div>
                        <div>Số tài khoản: <strong style={{ color: '#731328', fontSize: '13px' }}>1900888999</strong></div>
                        <div>Chủ tài khoản: <strong>CONG TY SOLIX GIFTS</strong></div>
                        <div>Nội dung CK: <strong>SOLIX {form.phone || 'SODIENTHOAI'}</strong></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Option 3: MoMo / VNPay */}
              <div
                onClick={() => setPaymentMethod('MOMO')}
                className={`solix-payment-option ${paymentMethod === 'MOMO' ? 'active' : ''}`}
              >
                <div className="solix-payment-radio">
                  {paymentMethod === 'MOMO' && <div className="solix-payment-radio-dot" />}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ShieldCheck size={18} style={{ color: '#731328' }} />
                    <strong style={{ fontSize: '14.5px', color: '#2A1016' }}>Ví điện tử MoMo / VNPay QR</strong>
                  </div>
                  <p style={{ fontSize: '12.5px', color: '#6B4E54', margin: '4px 0 0' }}>
                    Thanh toán an toàn, bảo mật cao qua cổng liên kết ví điện tử.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Order Review */}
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
              <span>Đơn Hàng Của Bạn</span>
              <span style={{ fontSize: '12px', background: '#FDEFD6', color: '#731328', padding: '3px 8px', borderRadius: '12px', fontWeight: 800 }}>
                {cartItems.reduce((s, i) => s + i.quantity, 0)} món
              </span>
            </h3>

            {/* List of items */}
            <div style={{ maxHeight: '280px', overflowY: 'auto', paddingRight: '4px', marginBottom: '16px' }} className="space-y-3">
              {cartItems.map((item) => (
                <div
                  key={`${item.product._id}_${item.variantName}`}
                  style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingBottom: '10px', borderBottom: '1px solid #F7ECE0' }}
                >
                  <img
                    src={item.product?.images?.[0] || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=150&q=80'}
                    alt={item.product?.name}
                    style={{ width: '48px', height: '48px', borderRadius: '10px', objectFit: 'cover', border: '1px solid #F3DCB7', flexShrink: 0 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#2A1016', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.product?.name}
                    </div>
                    <div style={{ fontSize: '11px', color: '#8C5963' }}>
                      SL: {item.quantity} x {formatCurrency(item.price)}
                    </div>
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 800, color: '#731328', textAlign: 'right', flexShrink: 0 }}>
                    {formatCurrency(item.price * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            {/* Calculations breakdown */}
            <div style={{ borderTop: '1px solid #F3DCB7', paddingTop: '14px', marginBottom: '20px' }} className="space-y-2">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#6B4E54' }}>
                <span>Tạm tính tiền hàng:</span>
                <span style={{ fontWeight: 700, color: '#2A1016' }}>{formatCurrency(subtotal)}</span>
              </div>

              {discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#BE123C' }}>
                  <span>Ưu đãi voucher ({couponCode}):</span>
                  <span style={{ fontWeight: 800 }}>-{formatCurrency(discount)}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#6B4E54' }}>
                <span>Phí vận chuyển:</span>
                <span style={{ fontWeight: 700, color: deliveryFee === 0 ? '#15803D' : '#2A1016' }}>
                  {deliveryFee === 0 ? 'Miễn phí' : formatCurrency(deliveryFee)}
                </span>
              </div>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                borderTop: '1.5px dashed #E8D2B4',
                paddingTop: '14px',
                marginTop: '10px'
              }}>
                <div>
                  <span style={{ fontSize: '14px', fontWeight: 800, color: '#2A1016', display: 'block' }}>Tổng thanh toán:</span>
                  <span style={{ fontSize: '11px', color: '#A07881' }}>(Đã gồm VAT & Hộp quà)</span>
                </div>
                <div style={{ fontSize: '24px', fontWeight: 900, color: '#731328', fontFamily: 'var(--font-display)' }}>
                  {formatCurrency(finalAmount)}
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="solix-btn-primary"
              style={{ width: '100%', padding: '15px 20px', fontSize: '15px' }}
            >
              {loading ? 'Đang Xử Lý Đơn Hàng...' : `Xác Nhận Đặt Hàng (${formatCurrency(finalAmount)})`}
            </button>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '14px' }}>
              <Link to="/cart" style={{ fontSize: '12.5px', color: '#8C5963', display: 'flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}>
                <ArrowLeft size={13} /> Quay lại điều chỉnh giỏ hàng
              </Link>
            </div>

            {/* Assistance hotline */}
            <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #F3DCB7', textAlign: 'center', fontSize: '12px', color: '#8C5963' }}>
              Cần hỗ trợ tư vấn đặt quà Tết doanh nghiệp?
              <div style={{ color: '#731328', fontWeight: 800, fontSize: '14px', marginTop: '3px' }}>
                Hotline 24/7: 1900 888 999
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CheckoutPage;
