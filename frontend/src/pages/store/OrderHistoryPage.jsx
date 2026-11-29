import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { orderApi } from '../../api/order.api';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import Loading from '../../components/common/Loading';

const OrderHistoryPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderApi.getOrders().then(res => {
      setOrders(res.data?.items || []);
    }).catch(err => console.error(err)).finally(() => setLoading(false));
  }, []);

  const getStatusBadge = (status) => {
    const map = {
      pending: { label: 'Chờ duyệt', color: 'badge-pending' },
      confirmed: { label: 'Đã xác nhận', color: 'badge-confirmed' },
      preparing: { label: 'Bếp đang làm', color: 'badge-preparing' },
      delivering: { label: 'Đang giao', color: 'badge-delivering' },
      completed: { label: 'Đã hoàn tất', color: 'badge-completed' },
      cancelled: { label: 'Đã hủy', color: 'badge-cancelled' }
    };
    const s = map[status] || { label: status, color: 'badge-pending' };
    return <span className={`badge ${s.color}`}>{s.label}</span>;
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <h1 className="text-3xl font-extrabold text-white mb-2">Lịch Sử Đơn Hàng</h1>
      <p className="text-sm text-slate-400 mb-8">Theo dõi tất cả đơn món ăn bạn đã đặt tại SOLIX</p>

      {loading ? (
        <Loading text="Đang tải lịch sử đơn..." />
      ) : orders.length === 0 ? (
        <div className="text-center py-16 bg-white/5 rounded-3xl border border-white/10">
          <ShoppingBag className="w-12 h-12 text-slate-500 mx-auto mb-3" />
          <p className="text-slate-400 text-sm mb-4">Bạn chưa có đơn hàng nào.</p>
          <Link to="/products" className="btn-pill-primary">Đặt món ngay</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order._id}
              className="bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 backdrop-blur-md hover:border-pink-500/40 transition-colors"
            >
              <div>
                <div className="flex items-center gap-3 mb-1.5">
                  <span className="font-mono font-bold text-pink-400 text-sm">#{order.orderCode}</span>
                  {getStatusBadge(order.orderStatus)}
                </div>
                <div className="text-xs text-slate-400 mb-2">
                  Đặt lúc: {formatDate(order.createdAt)} • {order.items?.length || 0} món
                </div>
                <div className="text-xs text-slate-300">
                  {order.items?.map(i => `${i.productName} (x${i.quantity})`).join(', ')}
                </div>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-6 border-t md:border-t-0 border-white/10 pt-3 md:pt-0">
                <div className="text-right">
                  <span className="text-[11px] text-slate-400 block">Tổng thanh toán</span>
                  <span className="text-base font-extrabold text-[#38bdf8] font-display">
                    {formatCurrency(order.finalAmount)}
                  </span>
                </div>
                <Link
                  to={`/orders/${order._id}`}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1 transition-colors"
                >
                  Chi tiết <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrderHistoryPage;
