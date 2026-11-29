import React, { useState, useEffect } from 'react';
import { reportApi } from '../../api/report.api';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import StatCard from '../../components/management/StatCard';
import ManagementTable from '../../components/management/ManagementTable';
import Loading from '../../components/common/Loading';
import { ShoppingCart, DollarSign, AlertTriangle, Package, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const ManagerDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportApi.getManagerDashboard()
      .then(res => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading text="Đang tải dữ liệu quản lý..." />;

  const orderColumns = [
    { header: 'Mã đơn', accessor: 'orderCode', render: (r) => <span className="font-mono font-bold text-pink-400">#{r.orderCode}</span> },
    { header: 'Khách hàng', accessor: 'customerInfo', render: (r) => r.customerInfo?.fullName },
    { header: 'Số điện thoại', accessor: 'phone', render: (r) => r.customerInfo?.phone },
    { header: 'Tổng tiền', accessor: 'finalAmount', render: (r) => <span className="font-bold text-[#38bdf8]">{formatCurrency(r.finalAmount)}</span> },
    {
      header: 'Trạng thái',
      accessor: 'orderStatus',
      render: (r) => <span className={`badge badge-${r.orderStatus}`}>{r.orderStatus}</span>
    },
    { header: 'Thời gian', accessor: 'createdAt', render: (r) => formatDate(r.createdAt) }
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-white">Bảng Điều Khiển Quản Lý Cửa Hàng</h1>
        <p className="text-xs text-slate-400 mt-1">Điều phối nhân viên, đơn đặt món, hàng tồn kho và nhà cung cấp</p>
      </div>

      <div className="stat-grid">
        <StatCard
          title="Đơn Hàng Mới Chờ Xử Lý"
          value={data?.pendingOrders || 0}
          subtitle="Cần phân công ngay"
          icon={ShoppingCart}
          color="pink"
        />
        <StatCard
          title="Doanh Thu Ngày Hôm Nay"
          value={formatCurrency(data?.todaySales || 0)}
          subtitle={`${data?.todayOrdersCount || 0} đơn đã tiếp nhận`}
          icon={DollarSign}
          color="blue"
        />
        <StatCard
          title="Món Ăn Sắp Hết Hàng"
          value={data?.lowStockCount || 0}
          subtitle="Cần nhập nguyên liệu"
          icon={AlertTriangle}
          color="amber"
        />
        <StatCard
          title="Tổng Số Món Ăn Trong Menu"
          value={data?.totalProducts || 0}
          icon={Package}
          color="emerald"
        />
      </div>

      {/* Recent Orders table */}
      <div className="mgmt-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-white">Đơn hàng mới tiếp nhận gần đây</h3>
          <Link to="/manager/orders" className="text-xs text-pink-400 hover:underline flex items-center gap-1 font-semibold">
            Xem tất cả đơn <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <ManagementTable columns={orderColumns} data={data?.recentOrders || []} />
      </div>
    </div>
  );
};

export default ManagerDashboard;
