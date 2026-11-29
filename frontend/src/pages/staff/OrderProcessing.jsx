import React, { useState, useEffect } from 'react';
import { orderApi } from '../../api/order.api';
import { formatCurrency } from '../../utils/formatCurrency';
import Loading from '../../components/common/Loading';
import { ChefHat, Bike, CheckCircle2, Clock } from 'lucide-react';

const OrderProcessing = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await orderApi.getOrders({ limit: 50 });
      setOrders(res.data?.items?.filter(o => ['pending', 'confirmed', 'preparing', 'delivering'].includes(o.orderStatus)) || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const changeStatus = async (id, status) => {
    try {
      await orderApi.updateStatus(id, { status });
      fetchOrders();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) return <Loading text="Đang tải hàng đợi chế biến & bàn giao..." />;

  const preparingOrders = orders.filter(o => o.orderStatus === 'confirmed' || o.orderStatus === 'preparing');
  const deliveringOrders = orders.filter(o => o.orderStatus === 'delivering');

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-white">Quy Trình Chế Biến & Bàn Giao Món Ăn</h1>
        <p className="text-xs text-slate-400 mt-1">Kanban Board theo dõi tiến độ bếp và shipper thời gian thực</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Column 1: Bếp đang chuẩn bị */}
        <div className="mgmt-card">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/10">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ChefHat className="w-4 h-4 text-purple-400" /> Khu vực Bếp Chế Biến ({preparingOrders.length})
            </h3>
            <span className="text-xs text-purple-400 font-bold bg-purple-500/10 px-2 py-0.5 rounded-full">Đang làm nóng</span>
          </div>

          <div className="space-y-4">
            {preparingOrders.map(o => (
              <div key={o._id} className="p-4 rounded-xl bg-white/5 border border-white/10">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-mono font-bold text-pink-400 text-xs">#{o.orderCode}</span>
                  <span className={`badge badge-${o.orderStatus}`}>{o.orderStatus}</span>
                </div>
                <div className="text-xs text-slate-300 font-medium mb-3">
                  {o.items?.map(i => (
                    <div key={i._id} className="flex justify-between py-0.5">
                      <span>• {i.productName} ({i.variantName})</span>
                      <strong className="text-white">x{i.quantity}</strong>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between items-center pt-3 border-t border-white/10">
                  <span className="text-xs font-bold text-[#38bdf8]">{formatCurrency(o.finalAmount)}</span>
                  <button
                    onClick={() => changeStatus(o._id, 'delivering')}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Bike className="w-3.5 h-3.5" /> Bàn giao Shipper
                  </button>
                </div>
              </div>
            ))}
            {preparingOrders.length === 0 && <p className="text-center text-xs text-slate-500 py-8">Bếp hiện đang thảnh thơi, không có đơn chờ!</p>}
          </div>
        </div>

        {/* Column 2: Shipper đang giao */}
        <div className="mgmt-card">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/10">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Bike className="w-4 h-4 text-cyan-400" /> Shipper Đang Trên Đường Giao ({deliveringOrders.length})
            </h3>
            <span className="text-xs text-cyan-400 font-bold bg-cyan-500/10 px-2 py-0.5 rounded-full">Dưới 20 phút</span>
          </div>

          <div className="space-y-4">
            {deliveringOrders.map(o => (
              <div key={o._id} className="p-4 rounded-xl bg-white/5 border border-white/10">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-mono font-bold text-pink-400 text-xs">#{o.orderCode}</span>
                  <span className="badge badge-delivering">Đang giao</span>
                </div>
                <p className="text-xs text-white font-semibold">{o.customerInfo?.fullName} - {o.customerInfo?.phone}</p>
                <p className="text-[11px] text-slate-400 mb-3">{o.customerInfo?.address}</p>
                <div className="flex justify-between items-center pt-3 border-t border-white/10">
                  <span className="text-xs font-bold text-[#38bdf8]">{formatCurrency(o.finalAmount)}</span>
                  <button
                    onClick={() => changeStatus(o._id, 'completed')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Đã giao xong
                  </button>
                </div>
              </div>
            ))}
            {deliveringOrders.length === 0 && <p className="text-center text-xs text-slate-500 py-8">Không có đơn nào đang giao.</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderProcessing;
