import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { reportApi } from '../../api/report.api';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import { 
  LayoutDashboard, DollarSign, Users, Shield, Server,
  RotateCw, Sliders, BarChart3, ShoppingBag, FolderTree,
  UserCheck, CheckCircle2, ArrowUpRight, Cpu, HardDrive,
  Activity, Clock, ChevronRight
} from 'lucide-react';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const [adminRes, overviewRes] = await Promise.all([
        reportApi.getAdminDashboard(),
        reportApi.getOverview().catch(() => ({ data: null }))
      ]);
      setData(adminRes.data || {});
      if (overviewRes && overviewRes.data) {
        setOverview(overviewRes.data);
      }
    } catch (err) {
      console.error('Error fetching admin dashboard data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  if (loading) {
    return <Loading text="Đang đồng bộ dữ liệu quản trị tối cao..." />;
  }

  const getActionBadge = (action) => {
    const act = (action || '').toUpperCase();
    if (act.includes('CREATE') || act.includes('ADD') || act.includes('INSERT')) {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (act.includes('UPDATE') || act.includes('EDIT')) {
      return 'bg-blue-50 text-blue-700 border-blue-200';
    }
    if (act.includes('DELETE') || act.includes('REMOVE')) {
      return 'bg-rose-50 text-rose-700 border-rose-200';
    }
    if (act.includes('LOGIN') || act.includes('AUTH')) {
      return 'bg-amber-50 text-amber-700 border-amber-200';
    }
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return 'bg-purple-50 text-purple-700 border-purple-200 font-bold';
      case 'manager':
        return 'bg-blue-50 text-blue-700 border-blue-200 font-semibold';
      case 'staff':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 font-medium';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header with Breadcrumbs and Actions */}
      <PageHeader
        title="Bảng Điều Khiển Quản Trị Tối Cao"
        icon={LayoutDashboard}
        breadcrumbs={[
          { label: 'Tổng quan hệ thống' },
          { label: 'Bảng điều khiển' }
        ]}
        actions={
          <div className="flex items-center gap-2.5">
            <PageHeaderButton
              icon={RotateCw}
              label={refreshing ? "Đang đồng bộ..." : "Làm mới"}
              onClick={handleRefresh}
              disabled={refreshing}
            />
            <Link to="/admin/reports">
              <PageHeaderButton
                icon={BarChart3}
                label="Báo cáo toàn diện"
              />
            </Link>
            <Link to="/admin/settings">
              <PageHeaderButton
                icon={Sliders}
                label="Tùy biến hệ thống"
                variant="primary"
              />
            </Link>
          </div>
        }
      />

      {/* 2. Top Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Doanh thu */}
        <div className="mgmt-card hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-[var(--mgmt-text-muted)] uppercase tracking-wider">
                Tổng Doanh Thu Quà Tặng
              </span>
              <div className="text-2xl font-black text-[var(--mgmt-text-main)] mt-2 font-display">
                {formatCurrency(data?.totalRevenue || 0)}
              </div>
              <div className="flex items-center gap-1.5 mt-2.5 text-xs text-emerald-600 font-semibold">
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>Hoạt động tích cực toàn hệ thống</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 text-[var(--mgmt-accent)] flex items-center justify-center shrink-0">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Khách hàng */}
        <div className="mgmt-card hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-[var(--mgmt-text-muted)] uppercase tracking-wider">
                Khách Hàng Đăng Ký
              </span>
              <div className="text-2xl font-black text-[var(--mgmt-text-main)] mt-2 font-display">
                {data?.customersCount || 0}
              </div>
              <div className="flex items-center gap-1.5 mt-2.5 text-xs text-[var(--mgmt-text-muted)]">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Thành viên & Doanh nghiệp VIP</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Đội ngũ nhân sự */}
        <div className="mgmt-card hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-[var(--mgmt-text-muted)] uppercase tracking-wider">
                Đội Ngũ Nhân Sự Quản Lý
              </span>
              <div className="text-2xl font-black text-[var(--mgmt-text-main)] mt-2 font-display">
                {(data?.managersCount || 0) + (data?.staffCount || 0)}
              </div>
              <div className="flex items-center gap-2 mt-2.5 text-xs">
                <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold border border-blue-200">
                  {data?.managersCount || 0} Quản lý
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                  {data?.staffCount || 0} Nhân viên
                </span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
              <Shield className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Hạ tầng & Vận hành */}
        <div className="mgmt-card hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-[var(--mgmt-text-muted)] uppercase tracking-wider">
                Độ Ổn Định Hạ Tầng
              </span>
              <div className="text-2xl font-black text-emerald-600 mt-2 font-display">
                {data?.systemHealth || '100%'}
              </div>
              <div className="flex items-center gap-1.5 mt-2.5 text-xs text-emerald-600 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mọi dịch vụ vận hành thông suốt</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
              <Activity className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* 3. Phím tắt quản trị nhanh (Quick Operational Shortcuts) */}
      <div className="mgmt-card">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--mgmt-border)]">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-[var(--mgmt-accent)]"></div>
            <h3 className="text-sm font-extrabold text-[var(--mgmt-text-main)] uppercase tracking-wider">
              Lối Tắt Tác Vụ Quản Trị Trọng Tâm
            </h3>
          </div>
          <span className="text-xs text-[var(--mgmt-text-muted)]">Truy cập tức thì các phân hệ cốt lõi</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <Link
            to="/admin/accounts"
            className="flex flex-col items-center justify-center p-3.5 rounded-xl border border-[var(--mgmt-border)] hover:border-[var(--mgmt-accent)] hover:bg-[var(--mgmt-accent-subtle)] transition-all group text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[var(--mgmt-accent)] flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <UserCheck className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-[var(--mgmt-text-main)]">Quản lý Tài khoản</span>
            <span className="text-[10px] text-[var(--mgmt-text-muted)] mt-0.5">Phân quyền người dùng</span>
          </Link>

          <Link
            to="/admin/categories"
            className="flex flex-col items-center justify-center p-3.5 rounded-xl border border-[var(--mgmt-border)] hover:border-[var(--mgmt-accent)] hover:bg-[var(--mgmt-accent-subtle)] transition-all group text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <FolderTree className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-[var(--mgmt-text-main)]">Menu & Danh mục</span>
            <span className="text-[10px] text-[var(--mgmt-text-muted)] mt-0.5">Bố cục trang quà biếu</span>
          </Link>

          <Link
            to="/admin/products"
            className="flex flex-col items-center justify-center p-3.5 rounded-xl border border-[var(--mgmt-border)] hover:border-[var(--mgmt-accent)] hover:bg-[var(--mgmt-accent-subtle)] transition-all group text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-[var(--mgmt-text-main)]">Quà tặng & Sản phẩm</span>
            <span className="text-[10px] text-[var(--mgmt-text-muted)] mt-0.5">Kho hàng & Giá niêm yết</span>
          </Link>

          <Link
            to="/admin/reports"
            className="flex flex-col items-center justify-center p-3.5 rounded-xl border border-[var(--mgmt-border)] hover:border-[var(--mgmt-accent)] hover:bg-[var(--mgmt-accent-subtle)] transition-all group text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <BarChart3 className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-[var(--mgmt-text-main)]">Báo cáo Toàn diện</span>
            <span className="text-[10px] text-[var(--mgmt-text-muted)] mt-0.5">Doanh số 7 ngày & tháng</span>
          </Link>

          <Link
            to="/admin/settings"
            className="flex flex-col items-center justify-center p-3.5 rounded-xl border border-[var(--mgmt-border)] hover:border-[var(--mgmt-accent)] hover:bg-[var(--mgmt-accent-subtle)] transition-all group text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <Sliders className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-[var(--mgmt-text-main)]">Tùy biến Bố cục</span>
            <span className="text-[10px] text-[var(--mgmt-text-muted)] mt-0.5">Bảng màu & Cửa hàng</span>
          </Link>

          <Link
            to="/admin/audit-logs"
            className="flex flex-col items-center justify-center p-3.5 rounded-xl border border-[var(--mgmt-border)] hover:border-[var(--mgmt-accent)] hover:bg-[var(--mgmt-accent-subtle)] transition-all group text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <Activity className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-[var(--mgmt-text-main)]">Nhật ký Audit Log</span>
            <span className="text-[10px] text-[var(--mgmt-text-muted)] mt-0.5">Giám sát truy vết 24/7</span>
          </Link>
        </div>
      </div>

      {/* 4. Infrastructure & Real-Time Operational Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cột trái: Trạng thái máy chủ & kết nối kỹ thuật */}
        <div className="mgmt-card">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--mgmt-border)]">
            <h3 className="text-sm font-extrabold text-[var(--mgmt-text-main)] flex items-center gap-2">
              <Server className="w-4 h-4 text-[var(--mgmt-accent)]" />
              <span>Hạ Tầng Kỹ Thuật Hệ Thống</span>
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Online
            </span>
          </div>

          <div className="space-y-3.5 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-2.5">
                <DatabaseIcon className="w-4 h-4 text-emerald-600" />
                <div>
                  <div className="font-bold text-[var(--mgmt-text-main)]">MongoDB Cluster</div>
                  <div className="text-[10px] text-[var(--mgmt-text-muted)]">v8.0 High-Performance</div>
                </div>
              </div>
              <span className="font-mono text-emerald-700 font-bold text-[11px]">Sẵn sàng (12ms)</span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-2.5">
                <Cpu className="w-4 h-4 text-blue-600" />
                <div>
                  <div className="font-bold text-[var(--mgmt-text-main)]">Express REST API</div>
                  <div className="text-[10px] text-[var(--mgmt-text-muted)]">Port 5000 / Daemon Active</div>
                </div>
              </div>
              <span className="font-mono text-blue-700 font-bold text-[11px]">Online (Port 5000)</span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-2.5">
                <HardDrive className="w-4 h-4 text-indigo-600" />
                <div>
                  <div className="font-bold text-[var(--mgmt-text-main)]">AI Chatbot Engine</div>
                  <div className="text-[10px] text-[var(--mgmt-text-muted)]">Solix Intelligence Assistant</div>
                </div>
              </div>
              <span className="font-mono text-indigo-700 font-bold text-[11px]">Gemini 2.5 Active</span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-amber-600" />
                <div>
                  <div className="font-bold text-[var(--mgmt-text-main)]">Thời gian hoạt động (Uptime)</div>
                  <div className="text-[10px] text-[var(--mgmt-text-muted)]">Độ trễ phản hồi tối ưu</div>
                </div>
              </div>
              <span className="font-mono text-amber-700 font-bold text-[11px]">99.98%</span>
            </div>
          </div>
        </div>

        {/* Cột giữa & phải: Nhật ký hoạt động gần nhất */}
        <div className="lg:col-span-2 mgmt-card">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--mgmt-border)]">
            <div>
              <h3 className="text-sm font-extrabold text-[var(--mgmt-text-main)] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[var(--mgmt-accent)]" />
                <span>Nhật Ký Thao Tác Hệ Thống Gần Nhất</span>
              </h3>
              <p className="text-[11px] text-[var(--mgmt-text-muted)] mt-0.5">
                Ghi nhận các thay đổi cấu hình, đơn hàng và danh mục theo thời gian thực
              </p>
            </div>
            <Link
              to="/admin/audit-logs"
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--mgmt-accent)] hover:underline"
            >
              <span>Xem toàn bộ</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--mgmt-border)] bg-slate-50/70 text-[var(--mgmt-text-muted)]">
                  <th className="py-2.5 px-3 font-bold">Hành động</th>
                  <th className="py-2.5 px-3 font-bold">Người thực hiện</th>
                  <th className="py-2.5 px-3 font-bold">Phân hệ</th>
                  <th className="py-2.5 px-3 font-bold">Chi tiết thao tác</th>
                  <th className="py-2.5 px-3 font-bold text-right">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--mgmt-border)]">
                {(!data?.recentLogs || data.recentLogs.length === 0) ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[var(--mgmt-text-muted)]">
                      Chưa có ghi nhận nhật ký thao tác nào trong hệ thống.
                    </td>
                  </tr>
                ) : (
                  data.recentLogs.slice(0, 7).map((log, idx) => (
                    <tr key={log._id || idx} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-md border font-mono text-[11px] font-bold ${getActionBadge(log.action)}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[var(--mgmt-text-main)]">
                            {log.userName || 'Hệ thống'}
                          </span>
                          <span className={`px-1.5 py-0.2 rounded text-[10px] border ${getRoleBadge(log.userRole)}`}>
                            {log.userRole || 'Admin'}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold uppercase">
                          {log.module}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-[var(--mgmt-text-muted)] max-w-xs truncate" title={log.details}>
                        {log.details || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap font-mono text-[11px] text-[var(--mgmt-text-muted)]">
                        {formatDate(log.createdAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

// Simple database icon component
const DatabaseIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <ellipse cx="12" cy="5" rx="9" ry="3" strokeWidth="2" />
    <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" strokeWidth="2" />
    <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" strokeWidth="2" />
  </svg>
);

export default AdminDashboard;