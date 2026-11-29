import React, { useState, useEffect } from 'react';
import { orderApi } from '../../api/order.api';
import ManagementTable from '../../components/management/ManagementTable';
import Loading from '../../components/common/Loading';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { CheckCircle2, ChefHat, Bike } from 'lucide-react';

const AssignedOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await orderApi.getOrders({ onlyAssigned: 'true' });
      setOrders(res.data?.items || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleUpdate = async (id, status) => {
    try {
      await orderApi.updateStatus(id, { status });
      fetchOrders();
    } catch (err) {
      alert(err.message);
    }
  };

  const columns = [
    { header: 'Mã đơn', accessor: 'orderCode', render: (r) => <span className="font-mono font-bold text-pink-400">#{r.orderCode}</span> },
    { header: 'Khách hàng', accessor: 'customerInfo', render: (r) => r.customerInfo?.fullName },
    { header: 'Số điện thoại', accessor: 'phone', render: (r) => r.customerInfo?.phone },
    { header: 'Món ăn', accessor: 'items', render: (r) => r.items?.map(i => `${i.productName} (x${i.quantity})`).join(', ') },
    { header: 'Tổng tiền', accessor: 'finalAmount', render: (r) => <span className="font-bold text-[#38bdf8]">{formatCurrency(r.finalAmount)}</span> },
    { header: 'Trạng thái', accessor: 'orderStatus', render: (r) => <span className={`badge badge-${r.orderStatus}`}>{r.orderStatus}</span> },
    {
      header: 'Cập nhật nhanh',
      accessor: '_id',
      render: (r) => (
        <div className="flex items-center gap-2">
          {r.orderStatus === 'confirmed' && (
            <button
              onClick={() => handleUpdate(r._id, 'preparing')}
              className="px-2.5 py-1 rounded-lg bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 text-xs font-semibold"
            >
              Chuyển Bếp
            </button>
          )}
          {r.orderStatus === 'preparing' && (
            <button
              onClick={() => handleUpdate(r._id, 'delivering')}
              className="px-2.5 py-1 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 text-xs font-semibold"
            >
              Giao hàng
            </button>
          )}
          {r.orderStatus === 'delivering' && (
            <button
              onClick={() => handleUpdate(r._id, 'completed')}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 text-xs font-semibold"
            >
              Đã giao
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-white">Đơn Hàng Được Giao Cho Bạn</h1>
        <p className="text-xs text-slate-400 mt-1">Danh sách đơn bạn được quản lý cửa hàng phân bổ trực tiếp</p>
      </div>

      <div className="mgmt-card">
        {loading ? <Loading text="Đang tải danh sách đơn..." /> : <ManagementTable columns={columns} data={orders} />}
      </div>
    </div>
  );
};

export default AssignedOrders;
