import React, { useState, useEffect } from 'react';
import { reportApi } from '../../api/report.api';
import { orderApi } from '../../api/order.api';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import StatCard from '../../components/management/StatCard';
import ManagementTable from '../../components/management/ManagementTable';
import Loading from '../../components/common/Loading';
import { ChefHat, ShoppingCart, Bike, Headphones, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const StaffDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportApi.getStaffDashboard()
      .then(res => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading text="Đang tải dữ liệu nhân viên..." />;

  const columns = [
    { header: 'Mã đơn', accessor: 'orderCode', render: (r) => <span className="font-mono font-bold text-pink-400">#{r.orderCode}</span> },
    { header: 'Khách hàng', accessor: 'customerInfo', render: (r) => r.customerInfo?.fullName },
    { header: 'Điện thoại', accessor: 'phone', render: (r) => r.customerInfo?.phone },
    { header: 'Địa chỉ nhận', accessor: 'address', render: (r) => r.customerInfo?.address },
    { header: 'Tổng tiền', accessor: 'finalAmount', render: (r) => <span className="font-bold text-[#38bdf8]">{formatCurrency(r.finalAmount)}</span> },
    { header: 'Trạng thái', accessor: 'orderStatus', render: (r) => <span className={`badge badge-${r.orderStatus}`}>{r.orderStatus}</span> },
    {
      header: 'Thao tác',
      accessor: '_id',
      render: (r) => (
        <Link to="/staff/processing" className="text-xs text-pink-400 font-bold hover:underline">
          Xử lý đơn →
        </Link>
      )
    }
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-white">Bảng Điều Khiển Nhân Viên Vận Hành</h1>
        <p className="text-xs text-slate-400 mt-1">Nhiệm vụ: Chế biến món, cập nhật tiến độ giao hàng và chăm sóc khách hàng</p>
      </div>

      <div className="stat-grid">
        <StatCard
          title="Đơn Được Giao Cho Bạn"
          value={data?.assignedOrders?.length || 0}
          subtitle="Cần hoàn tất"
          icon={ShoppingCart}
          color="pink"
        />
        <StatCard
          title="Đang Trên Đường Giao"
          value={data?.readyToShipCount || 0}
          subtitle="Đơn shipper đang chạy"
          icon={Bike}
          color="blue"
        />
        <StatCard
          title="Yêu Cầu Hỗ Trợ Khách Hàng"
          value={data?.activeSupportCount || 0}
          subtitle="Cần phản hồi chat"
          icon={Headphones}
          color="emerald"
        />
      </div>

      <div className="mgmt-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-white">Các đơn hàng trong phiên làm việc</h3>
          <Link to="/staff/assigned-orders" className="text-xs text-pink-400 hover:underline flex items-center gap-1 font-semibold">
            Xem toàn bộ <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <ManagementTable columns={columns} data={data?.assignedOrders || []} />
      </div>
    </div>
  );
};

export default StaffDashboard;
