import React, { useState, useEffect } from 'react';
import { reportApi } from '../../api/report.api';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import StatCard from '../../components/management/StatCard';
import ManagementTable from '../../components/management/ManagementTable';
import Loading from '../../components/common/Loading';
import { Users, DollarSign, Activity, ShieldAlert, CheckCircle, Sliders } from 'lucide-react';
import { Link } from 'react-router-dom';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportApi.getAdminDashboard()
      .then(res => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading text="Đang tải dữ liệu tổng quan quản trị..." />;

  const auditColumns = [
    {
      header: 'Hành động',
      accessor: 'action',
      render: (row) => (
        <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#2563EB] border border-blue-200 font-bold font-mono text-xs">
          {row.action}
        </span>
      )
    },
    {
      header: 'Người thực hiện',
      accessor: 'userName',
      render: (row) => <span className="font-semibold text-slate-800">{row.userName} ({row.userRole})</span>
    },
    {
      header: 'Phân hệ',
      accessor: 'module',
      render: (row) => <span className="uppercase text-xs font-bold text-slate-600">{row.module}</span>
    },
    {
      header: 'Chi tiết',
      accessor: 'details',
      render: (row) => <span className="text-slate-700 text-xs">{row.details}</span>
    },
    {
      header: 'Thời gian',
      accessor: 'createdAt',
      render: (row) => <span className="text-slate-500 text-xs">{formatDate(row.createdAt)}</span>
    }
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--mgmt-text-main)]">
            Bảng Điều Khiển Quản Trị Tối Cao
          </h1>
          <p className="text-xs text-[var(--mgmt-text-muted)] mt-1">
            Giám sát toàn bộ hoạt động, phân quyền và cấu hình giao diện
          </p>
        </div>
        <Link
          to="/admin/settings"
          className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#2563EB] hover:bg-[#1D4ED8] text-white flex items-center gap-2 shadow-sm transition-all"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Tùy biến Bố cục & Màu sắc</span>
        </Link>
      </div>

      {/* Metric Cards */}
      <div className="stat-grid">
        <StatCard
          title="Tổng Doanh Thu Toàn Hệ Thống"
          value={formatCurrency(data?.totalRevenue || 0)}
          icon={DollarSign}
          color="blue"
        />
        <StatCard
          title="Tài Khoản Quản Lý"
          value={data?.managersCount || 0}
          icon={ShieldAlert}
          color="navy"
        />
        <StatCard
          title="Đội Ngũ Nhân Viên"
          value={data?.staffCount || 0}
          icon={Users}
          color="emerald"
        />
        <StatCard
          title="Khách Hàng Đã Đăng Ký"
          value={data?.customersCount || 0}
          icon={Activity}
          color="amber"
        />
      </div>

      {/* System Health & Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        <div className="mgmt-card">
          <h3 className="text-base font-bold text-[var(--mgmt-text-main)] mb-4 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span>Trạng thái hạ tầng</span>
          </h3>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between pb-2.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Database Engine:</span>
              <span className="text-emerald-700 font-bold">MongoDB Cluster v8.0</span>
            </div>
            <div className="flex justify-between pb-2.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Node Backend API:</span>
              <span className="text-[#2563EB] font-bold">Express.js (Active)</span>
            </div>
            <div className="flex justify-between pb-2.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Chatbot AI Engine:</span>
              <span className="text-[#1E3A8A] font-bold">Solix Intelligence v2.6</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Độ ổn định:</span>
              <span className="text-slate-900 font-bold">{data?.systemHealth || '100%'}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 mgmt-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[var(--mgmt-text-main)]">
              Nhật ký hoạt động gần nhất
            </h3>
            <Link to="/admin/audit-logs" className="text-xs text-[#2563EB] hover:underline font-bold">
              Xem tất cả
            </Link>
          </div>
          <ManagementTable columns={auditColumns} data={data?.recentLogs || []} />
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
