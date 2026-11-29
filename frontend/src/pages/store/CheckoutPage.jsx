import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useCart } from '../../hooks/useCart';
import { useAuth } from '../../hooks/useAuth';
import { orderApi } from '../../api/order.api';
import { formatCurrency } from '../../utils/formatCurrency';
import { CheckCircle2, ShieldCheck, Truck, CreditCard, Banknote } from 'lucide-react';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

const CheckoutPage = () => {
  const { cartItems, subtotal, clearCart } = useCart();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const couponCode = location.state?.couponCode || '';

  const [form, setForm] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    note: ''
  });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [orderSuccess, setOrderSuccess] = useState(null);

  const deliveryFee = subtotal >= 1000000 ? 0 : 35000;
  const discount = couponCode === 'TET2026' ? Math.min(300000, subtotal * 0.1) : couponCode === 'FREESHIP' ? 35000 : couponCode === 'SOLIX50' ? Math.min(100000, subtotal * 0.5) : 0;
  const finalAmount = Math.max(0, subtotal - discount + deliveryFee);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.fullName || !form.phone || !form.address) {
      setError('Vui lòng điền đầy đủ họ tên, số điện thoại và địa chỉ giao hàng.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const payload = {
        customerInfo: form,
        items: cartItems.map(item => ({
          product: item.product._id,
          variantName: item.variantName,
          quantity: item.quantity
        })),
        paymentMethod,
        couponCode
      };

      const res = await orderApi.createOrder(payload);
      setOrderSuccess(res.data);
      clearCart();
    } catch (err) {
      setError(err.message || 'Không thể tạo đơn hàng.');
    } finally {
      setLoading(false);
    }
  };

  if (orderSuccess) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-16 text-center">
        <div className="w-20 h-20 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto mb-6 text-emerald-400">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <h1 className="text-3xl font-extrabold text-white mb-2">Đặt Hàng Thành Công!</h1>
        <p className="text-slate-300 text-sm mb-4">
          Mã đơn hàng của bạn là: <strong className="text-pink-400 font-mono text-base">#{orderSuccess.orderCode}</strong>
        </p>
        <p className="text-xs text-slate-400 max-w-md mx-auto mb-8">
          Đầu bếp của Solix đang bắt đầu chuẩn bị món ăn nóng hổi. Shipper sẽ giao đến địa chỉ của bạn trong vòng 20 phút.
        </p>

        <div className="flex items-center justify-center gap-4">
          <Link to={`/orders/${orderSuccess._id}`} className="btn-pill-primary">
            Theo dõi tiến độ đơn hàng
          </Link>
          <Link to="/" className="btn-pill-demo">
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="store-container-inner py-10">
      <h1 className="text-3xl font-extrabold text-[#731328] mb-8">Xác Nhận Đặt Hàng</h1>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Form: Shipping & Payment */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Truck className="w-5 h-5 text-pink-400" /> Thông tin giao hàng
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Họ và tên người nhận"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Nguyễn Văn A"
                required
              />
              <Input
                label="Số điện thoại"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0912 345 678"
                required
              />
            </div>

            <Input
              label="Địa chỉ giao hàng chi tiết"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Số nhà, tên đường, phường/xã, quận/huyện..."
              required
            />

            <Input
              label="Ghi chú giao hàng (nếu có)"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="VD: Giao trước 12h, gọi trước khi đến..."
            />
          </div>

          {/* Payment Method */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-pink-400" /> Phương thức thanh toán
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                { id: 'COD', title: 'Tiền mặt (COD)', desc: 'Thanh toán khi nhận món ăn', icon: Banknote },
                { id: 'BANKING', title: 'Chuyển khoản QR', desc: 'VietQR thanh toán tức thì', icon: CreditCard },
                { id: 'MOMO', title: 'Ví điện tử MoMo', desc: 'Quét mã ví MoMo tiện lợi', icon: ShieldCheck }
              ].map((p) => {
                const Icon = p.icon;
                const active = paymentMethod === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => setPaymentMethod(p.id)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      active
                        ? 'bg-pink-600/15 border-pink-500 shadow-md shadow-pink-500/20'
                        : 'bg-white/5 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <Icon className={`w-5 h-5 mb-2 ${active ? 'text-pink-400' : 'text-slate-400'}`} />
                    <h5 className="text-sm font-bold text-white">{p.title}</h5>
                    <p className="text-[11px] text-slate-400 mt-1">{p.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Summary */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-xl h-fit">
          <h3 className="text-base font-bold text-white mb-4">Chi tiết thanh toán</h3>

          <div className="space-y-3 mb-6 max-h-60 overflow-y-auto pr-2">
            {cartItems.map((item) => (
              <div key={item.product._id} className="flex justify-between text-xs">
                <span className="text-slate-300">
                  {item.quantity}x {item.product.name}
                </span>
                <span className="font-semibold text-white">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-white/10 pt-4 space-y-2 text-xs mb-6">
            <div className="flex justify-between text-slate-400">
              <span>Tạm tính:</span>
              <span className="text-white font-medium">{formatCurrency(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-pink-400">
                <span>Ưu đãi voucher ({couponCode}):</span>
                <span className="font-semibold">-{formatCurrency(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-400">
              <span>Phí vận chuyển:</span>
              <span className="text-white font-medium">
                {deliveryFee === 0 ? <span className="text-emerald-400">Miễn phí</span> : formatCurrency(deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between text-sm font-bold text-white border-t border-white/10 pt-3">
              <span>Tổng thanh toán:</span>
              <span className="text-[#38bdf8] text-lg font-display">{formatCurrency(finalAmount)}</span>
            </div>
          </div>

          <Button
            type="submit"
            loading={loading}
            className="w-full btn-pill-primary justify-center py-3 text-center"
          >
            Xác nhận đặt đơn hàng ({formatCurrency(finalAmount)})
          </Button>
        </div>
      </form>
    </div>
  );
};

export default CheckoutPage;
