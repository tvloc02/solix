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
  Activity, Clock, ChevronRight, Database
} from 'lucide-react';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const res = await reportApi.getAdminDashboard();
      setData(res.data || {});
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

  const getActionBadgeStyle = (action) => {
    const act = (action || '').toUpperCase();
    if (act.includes('CREATE') || act.includes('ADD') || act.includes('INSERT')) {
      return { background: '#ECFDF5', color: '#047857', borderColor: '#A7F3D0' };
    }
    if (act.includes('UPDATE') || act.includes('EDIT')) {
      return { background: '#EFF6FF', color: '#1D4ED8', borderColor: '#BFDBFE' };
    }
    if (act.includes('DELETE') || act.includes('REMOVE')) {
      return { background: '#FFF1F2', color: '#BE123C', borderColor: '#FECDD3' };
    }
    if (act.includes('LOGIN') || act.includes('AUTH')) {
      return { background: '#FEF3C7', color: '#B45309', borderColor: '#FDE68A' };
    }
    return { background: '#F1F5F9', color: '#334155', borderColor: '#CBD5E1' };
  };

  const getRoleBadgeStyle = (role) => {
    switch (role) {
      case 'admin':
        return { background: '#FAF5FF', color: '#7E22CE', borderColor: '#E9D5FF' };
      case 'manager':
        return { background: '#EFF6FF', color: '#1D4ED8', borderColor: '#BFDBFE' };
      case 'staff':
        return { background: '#ECFDF5', color: '#047857', borderColor: '#A7F3D0' };
      default:
        return { background: '#F8FAFC', color: '#475569', borderColor: '#E2E8F0' };
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* 1. Top Header Bar (No double breadcrumb: breadcrumbs={[]}) */}
      <PageHeader
        title="Bảng Điều Khiển Quản Trị Tối Cao"
        icon={LayoutDashboard}
        breadcrumbs={[]}
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <PageHeaderButton
              icon={RotateCw}
              label={refreshing ? "Đang đồng bộ..." : "Làm mới"}
              onClick={handleRefresh}
              disabled={refreshing}
            />
            <Link to="/admin/reports" style={{ textDecoration: 'none' }}>
              <PageHeaderButton
                icon={BarChart3}
                label="Báo cáo toàn diện"
              />
            </Link>
            <Link to="/admin/settings" style={{ textDecoration: 'none' }}>
              <PageHeaderButton
                icon={Sliders}
                label="Tùy biến hệ thống"
                variant="primary"
              />
            </Link>
          </div>
        }
      />

      {/* 2. Top Executive KPI Grid */}
      <div className="dash-kpi-grid">
        {/* Doanh thu */}
        <div className="dash-kpi-card">
          <div className="dash-kpi-info">
            <span className="dash-kpi-label">Tổng Doanh Thu Quà Tặng</span>
            <div className="dash-kpi-value">
              {formatCurrency(data?.totalRevenue || 0)}
            </div>
            <div className="dash-kpi-badge">
              <ArrowUpRight size={14} />
              <span>Hoạt động tích cực toàn hệ thống</span>
            </div>
          </div>
          <div className="dash-kpi-icon-box blue">
            <DollarSign size={24} />
          </div>
        </div>

        {/* Khách hàng */}
        <div className="dash-kpi-card">
          <div className="dash-kpi-info">
            <span className="dash-kpi-label">Khách Hàng Đăng Ký</span>
            <div className="dash-kpi-value">
              {data?.customersCount || 0}
            </div>
            <div className="dash-kpi-badge muted">
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981', display: 'inline-block' }}></span>
              <span>Thành viên & Doanh nghiệp VIP</span>
            </div>
          </div>
          <div className="dash-kpi-icon-box amber">
            <Users size={24} />
          </div>
        </div>

        {/* Đội ngũ nhân sự */}
        <div className="dash-kpi-card">
          <div className="dash-kpi-info">
            <span className="dash-kpi-label">Đội Ngũ Nhân Sự Quản Lý</span>
            <div className="dash-kpi-value">
              {(data?.managersCount || 0) + (data?.staffCount || 0)}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '6px', background: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE' }}>
                {data?.managersCount || 0} Quản lý
              </span>
              <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '6px', background: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0' }}>
                {data?.staffCount || 0} Nhân viên
              </span>
            </div>
          </div>
          <div className="dash-kpi-icon-box indigo">
            <Shield size={24} />
          </div>
        </div>

        {/* Hạ tầng & Vận hành */}
        <div className="dash-kpi-card">
          <div className="dash-kpi-info">
            <span className="dash-kpi-label">Độ Ổn Định Hạ Tầng</span>
            <div className="dash-kpi-value" style={{ color: '#059669' }}>
              {data?.systemHealth || '100%'}
            </div>
            <div className="dash-kpi-badge">
              <CheckCircle2 size={14} />
              <span>Mọi dịch vụ vận hành thông suốt</span>
            </div>
          </div>
          <div className="dash-kpi-icon-box emerald">
            <Activity size={24} />
          </div>
        </div>
      </div>

      {/* 3. Lối Tắt Tác Vụ Quản Trị Trọng Tâm */}
      <div className="dash-shortcuts-card">
        <div className="dash-card-header">
          <div className="dash-card-title">
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--mgmt-accent, #2563EB)', display: 'inline-block' }}></span>
            <span>LỐI TẮT TÁC VỤ QUẢN TRỊ TRỌNG TÂM</span>
          </div>
          <span className="dash-card-subtitle">Truy cập tức thì các phân hệ cốt lõi</span>
        </div>

        <div className="dash-shortcuts-grid">
          <Link to="/admin/accounts" className="dash-shortcut-item">
            <div className="dash-shortcut-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
              <UserCheck size={20} />
            </div>
            <span className="dash-shortcut-title">Quản lý Tài khoản</span>
            <span className="dash-shortcut-desc">Phân quyền người dùng</span>
          </Link>

          <Link to="/admin/categories" className="dash-shortcut-item">
            <div className="dash-shortcut-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>
              <FolderTree size={20} />
            </div>
            <span className="dash-shortcut-title">Menu & Danh mục</span>
            <span className="dash-shortcut-desc">Bố cục trang quà biếu</span>
          </Link>

          <Link to="/admin/products" className="dash-shortcut-item">
            <div className="dash-shortcut-icon" style={{ background: '#ECFDF5', color: '#059669' }}>
              <ShoppingBag size={20} />
            </div>
            <span className="dash-shortcut-title">Quà tặng & Sản phẩm</span>
            <span className="dash-shortcut-desc">Kho hàng & Giá niêm yết</span>
          </Link>

          <Link to="/admin/reports" className="dash-shortcut-item">
            <div className="dash-shortcut-icon" style={{ background: '#FAF5FF', color: '#9333EA' }}>
              <BarChart3 size={20} />
            </div>
            <span className="dash-shortcut-title">Báo cáo Toàn diện</span>
            <span className="dash-shortcut-desc">Doanh số 7 ngày & tháng</span>
          </Link>

          <Link to="/admin/settings" className="dash-shortcut-item">
            <div className="dash-shortcut-icon" style={{ background: '#FFF1F2', color: '#E11D48' }}>
              <Sliders size={20} />
            </div>
            <span className="dash-shortcut-title">Tùy biến Bố cục</span>
            <span className="dash-shortcut-desc">Bảng màu & Cửa hàng</span>
          </Link>

          <Link to="/admin/audit-logs" className="dash-shortcut-item">
            <div className="dash-shortcut-icon" style={{ background: '#EEF2FF', color: '#4F46E5' }}>
              <Activity size={20} />
            </div>
            <span className="dash-shortcut-title">Nhật ký Audit Log</span>
            <span className="dash-shortcut-desc">Giám sát truy vết 24/7</span>
          </Link>
        </div>
      </div>

      {/* 4. Infrastructure & Real-Time Operational Overview */}
      <div className="dash-columns-grid">
        {/* Cột trái: Trạng thái máy chủ & kết nối kỹ thuật */}
        <div style={{
          background: 'var(--mgmt-card-bg, #FFFFFF)',
          border: '1px solid var(--mgmt-border, #E2E8F0)',
          borderRadius: '18px',
          padding: '20px 22px',
          boxShadow: 'var(--mgmt-shadow)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '14px', marginBottom: '16px', borderBottom: '1px solid var(--mgmt-border, #F1F5F9)' }}>
            <h3 style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              <Server size={18} color="var(--mgmt-accent, #2563EB)" />
              <span>Hạ Tầng Kỹ Thuật Hệ Thống</span>
            </h3>
            <span style={{ padding: '3px 9px', borderRadius: '999px', fontSize: '11px', fontWeight: 700, background: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0' }}>
              Online
            </span>
          </div>

          <div className="dash-infra-list">
            <div className="dash-infra-item">
              <div className="dash-infra-item-left">
                <div className="dash-infra-icon-box" style={{ background: '#ECFDF5', color: '#059669' }}>
                  <Database size={16} />
                </div>
                <div>
                  <div className="dash-infra-name">MongoDB Cluster</div>
                  <div className="dash-infra-sub">v8.0 High-Performance</div>
                </div>
              </div>
              <span className="dash-infra-badge" style={{ background: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0' }}>
                12ms
              </span>
            </div>

            <div className="dash-infra-item">
              <div className="dash-infra-item-left">
                <div className="dash-infra-icon-box" style={{ background: '#EFF6FF', color: '#2563EB' }}>
                  <Cpu size={16} />
                </div>
                <div>
                  <div className="dash-infra-name">Express REST API</div>
                  <div className="dash-infra-sub">Port 5000 Active</div>
                </div>
              </div>
              <span className="dash-infra-badge" style={{ background: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE' }}>
                Port 5000
              </span>
            </div>

            <div className="dash-infra-item">
              <div className="dash-infra-item-left">
                <div className="dash-infra-icon-box" style={{ background: '#EEF2FF', color: '#4F46E5' }}>
                  <HardDrive size={16} />
                </div>
                <div>
                  <div className="dash-infra-name">AI Assistant Engine</div>
                  <div className="dash-infra-sub">Solix Intelligence</div>
                </div>
              </div>
              <span className="dash-infra-badge" style={{ background: '#EEF2FF', color: '#4338CA', border: '1px solid #C7D2FE' }}>
                Gemini 2.5
              </span>
            </div>

            <div className="dash-infra-item">
              <div className="dash-infra-item-left">
                <div className="dash-infra-icon-box" style={{ background: '#FEF3C7', color: '#D97706' }}>
                  <Clock size={16} />
                </div>
                <div>
                  <div className="dash-infra-name">Độ Ổn Định Uptime</div>
                  <div className="dash-infra-sub">Tự động giám sát liên tục</div>
                </div>
              </div>
              <span className="dash-infra-badge" style={{ background: '#FEF3C7', color: '#B45309', border: '1px solid #FDE68A' }}>
                99.98%
              </span>
            </div>
          </div>
        </div>

        {/* Cột giữa & phải: Nhật ký hoạt động gần nhất */}
        <div style={{
          background: 'var(--mgmt-card-bg, #FFFFFF)',
          border: '1px solid var(--mgmt-border, #E2E8F0)',
          borderRadius: '18px',
          padding: '20px 22px',
          boxShadow: 'var(--mgmt-shadow)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '14px', marginBottom: '16px', borderBottom: '1px solid var(--mgmt-border, #F1F5F9)' }}>
            <div>
              <h3 style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                <Activity size={18} color="var(--mgmt-accent, #2563EB)" />
                <span>Nhật Ký Thao Tác Hệ Thống Gần Nhất</span>
              </h3>
              <p style={{ fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', margin: '3px 0 0 0' }}>
                Ghi nhận các thay đổi cấu hình, đơn hàng và danh mục thời gian thực
              </p>
            </div>
            <Link
              to="/admin/audit-logs"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-accent, #2563EB)', textDecoration: 'none' }}
            >
              <span>Xem toàn bộ</span>
              <ChevronRight size={14} />
            </Link>
          </div>

          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Hành động</th>
                  <th>Người thực hiện</th>
                  <th>Phân hệ</th>
                  <th>Chi tiết thao tác</th>
                  <th style={{ textAlign: 'right' }}>Thời gian</th>
                </tr>
              </thead>
              <tbody>
                {(!data?.recentLogs || data.recentLogs.length === 0) ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '30px', textAlign: 'center', color: 'var(--mgmt-text-muted, #64748B)' }}>
                      Chưa có ghi nhận nhật ký thao tác nào trong hệ thống.
                    </td>
                  </tr>
                ) : (
                  data.recentLogs.slice(0, 6).map((log, idx) => {
                    const actStyle = getActionBadgeStyle(log.action);
                    const roleStyle = getRoleBadgeStyle(log.userRole);

                    return (
                      <tr key={log._id || idx}>
                        <td>
                          <span className="action-pill" style={actStyle}>
                            {log.action}
                          </span>
                        </td>
                        <td>
                          <span style={{ fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)' }}>
                            {log.userName || 'Hệ thống'}
                          </span>
                          <span className="role-pill" style={roleStyle}>
                            {log.userRole || 'Admin'}
                          </span>
                        </td>
                        <td>
                          <span style={{ padding: '2px 6px', borderRadius: '4px', background: '#F1F5F9', color: '#475569', fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', fontFamily: 'monospace' }}>
                            {log.module}
                          </span>
                        </td>
                        <td style={{ color: 'var(--mgmt-text-muted, #475569)', maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={log.details}>
                          {log.details || '—'}
                        </td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap', color: 'var(--mgmt-text-muted, #64748B)', fontFamily: 'monospace', fontSize: '11px' }}>
                          {formatDate(log.createdAt)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;