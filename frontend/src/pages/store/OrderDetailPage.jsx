import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { orderApi } from '../../api/order.api';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { ArrowLeft, CheckCircle2, Clock, Phone, MapPin, User, Bike } from 'lucide-react';
import Loading from '../../components/common/Loading';

const OrderDetailPage = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderApi.getById(id).then(res => setOrder(res.data)).catch(console.error).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Loading text="Đang tải chi tiết đơn hàng..." />;
  if (!order) return <div className="text-center py-20 text-slate-400">Không tìm thấy đơn hàng.</div>;

  const statuses = ['pending', 'confirmed', 'preparing', 'delivering', 'completed'];
  const statusLabels = {
    pending: 'Đã nhận đơn',
    confirmed: 'Đã duyệt',
    preparing: 'Bếp đang nấu',
    delivering: 'Shipper đang giao',
    completed: 'Giao thành công'
  };

  const currentIdx = statuses.indexOf(order.orderStatus);

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      <Link to="/orders/history" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-6">
        <ArrowLeft className="w-4 h-4" /> Quay lại danh sách đơn
      </Link>

      {/* Progress Timeline Header */}
      <div className="bg-white/5 border border-white/10 rounded-3xl p-6 md:p-8 backdrop-blur-xl mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <span className="text-xs text-slate-400">Chi tiết đơn hàng</span>
            <h1 className="text-2xl font-extrabold text-white font-mono">#{order.orderCode}</h1>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-400 block">Thời gian đặt</span>
            <span className="text-sm font-semibold text-slate-200">{formatDate(order.createdAt)}</span>
          </div>
        </div>

        {/* Step Timeline Indicator */}
        <div className="grid grid-cols-5 gap-2 text-center">
          {statuses.map((st, i) => {
            const isDone = i <= currentIdx && order.orderStatus !== 'cancelled';
            const isCurrent = i === currentIdx;
            return (
              <div key={st} className="flex flex-col items-center">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs mb-2 transition-all ${
                    isDone
                      ? 'bg-pink-600 text-white shadow-lg shadow-pink-600/40 ring-2 ring-pink-400/50'
                      : 'bg-white/10 text-slate-500'
                  }`}
                >
                  {isDone ? '✓' : i + 1}
                </div>
                <span className={`text-[11px] font-semibold ${isCurrent ? 'text-pink-400' : isDone ? 'text-slate-200' : 'text-slate-500'}`}>
                  {statusLabels[st]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Items List */}
        <div className="md:col-span-2 bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
          <h3 className="text-base font-bold text-white mb-4">Các món đã đặt</h3>
          <div className="divide-y divide-white/10 space-y-3">
            {order.items?.map((item, idx) => (
              <div key={idx} className="pt-3 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white">{item.productName}</h4>
                  <span className="text-xs text-pink-400">{item.variantName}</span>
                  <div className="text-xs text-slate-400 mt-0.5">Số lượng: x{item.quantity}</div>
                </div>
                <div className="text-sm font-extrabold text-[#38bdf8] font-display">
                  {formatCurrency(item.price * item.quantity)}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-white/10 mt-6 pt-4 space-y-2 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Tạm tính:</span>
              <span className="text-white font-medium">{formatCurrency(order.totalAmount)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-pink-400">
                <span>Voucher giảm giá:</span>
                <span className="font-semibold">-{formatCurrency(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-400">
              <span>Phí giao hàng:</span>
              <span className="text-white font-medium">{formatCurrency(order.deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-white border-t border-white/10 pt-3">
              <span>Tổng thanh toán:</span>
              <span className="text-[#38bdf8] text-xl font-display">{formatCurrency(order.finalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Receiver info */}
        <div className="space-y-6">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
            <h3 className="text-sm font-bold text-white mb-3">Người nhận</h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li className="flex items-center gap-2 font-semibold text-white">
                <User className="w-4 h-4 text-pink-400" /> {order.customerInfo?.fullName}
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-pink-400" /> {order.customerInfo?.phone}
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-pink-400 shrink-0 mt-0.5" /> {order.customerInfo?.address}
              </li>
            </ul>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
            <h3 className="text-sm font-bold text-white mb-3">Hình thức & Nhân viên</h3>
            <div className="text-xs text-slate-300 space-y-2">
              <p>Thanh toán: <strong className="text-white uppercase">{order.paymentMethod}</strong> ({order.paymentStatus === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'})</p>
              {order.assignedStaff && (
                <div className="flex items-center gap-2 pt-2 border-t border-white/10 text-emerald-400">
                  <Bike className="w-4 h-4" /> Nhân viên phụ trách: <strong>{order.assignedStaff.name}</strong>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailPage;
