import React, { useState, useEffect } from 'react';
import { reportApi } from '../../api/report.api';
import { formatCurrency } from '../../utils/formatCurrency';
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import { 
  BarChart3, TrendingUp, DollarSign, ShoppingBag, 
  Users, RotateCw, ArrowUpRight, Award,
  PackageCheck, CreditCard, Sparkles, CheckCircle2,
  ChevronRight, Gift
} from 'lucide-react';
import { Link } from 'react-router-dom';

const SystemReports = () => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRange, setSelectedRange] = useState('7days');
  const [hoveredDay, setHoveredDay] = useState(null);

  const fetchReports = async () => {
    try {
      const res = await reportApi.getOverview();
      setReport(res.data || null);
    } catch (err) {
      console.error('Error fetching system reports:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchReports();
  };

  if (loading) {
    return <Loading text="Đang tổng hợp số liệu báo cáo hoạt động & tài chính..." />;
  }

  const chartItems = report?.chartData || [];
  const maxRevenue = Math.max(...chartItems.map(item => item.revenue || 0), 1000000);
  const total7DayRevenue = chartItems.reduce((acc, curr) => acc + (curr.revenue || 0), 0);
  const avgDailyRevenue = chartItems.length > 0 ? Math.round(total7DayRevenue / chartItems.length) : 0;
  const bestDay = chartItems.reduce((best, curr) => (curr.revenue > (best?.revenue || 0) ? curr : best), chartItems[0]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* 1. Header (No double breadcrumbs: breadcrumbs={[]}) */}
      <PageHeader
        title="Báo Cáo Toàn Diện Hoạt Động & Tài Chính"
        icon={BarChart3}
        breadcrumbs={[]}
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <PageHeaderButton
              icon={RotateCw}
              label={refreshing ? "Đang đồng bộ..." : "Làm mới"}
              onClick={handleRefresh}
              disabled={refreshing}
            />
            <div style={{
              display: 'inline-flex',
              padding: '3px',
              background: '#F1F5F9',
              borderRadius: '12px',
              border: '1px solid var(--mgmt-border, #E2E8F0)'
            }}>
              {['7days', 'month', 'year'].map(r => {
                const label = r === '7days' ? '7 Ngày qua' : (r === 'month' ? 'Tháng này' : 'Năm 2026');
                const isActive = selectedRange === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSelectedRange(r)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '9px',
                      fontSize: '11.5px',
                      fontWeight: isActive ? 800 : 600,
                      border: 'none',
                      background: isActive ? '#FFFFFF' : 'transparent',
                      color: isActive ? 'var(--mgmt-accent, #2563EB)' : 'var(--mgmt-text-muted, #64748B)',
                      boxShadow: isActive ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        }
      />

      {/* 2. Top Metric Cards (dash-kpi-grid) */}
      <div className="dash-kpi-grid">
        {/* Doanh thu tháng này */}
        <div className="dash-kpi-card">
          <div className="dash-kpi-info">
            <span className="dash-kpi-label">Doanh Thu Tháng Này</span>
            <div className="dash-kpi-value">
              {formatCurrency(report?.monthRevenue || 0)}
            </div>
            <div className="dash-kpi-badge">
              <ArrowUpRight size={14} />
              <span>{report?.monthOrdersCount || 0} đơn hàng thành công</span>
            </div>
          </div>
          <div className="dash-kpi-icon-box blue">
            <DollarSign size={24} />
          </div>
        </div>

        {/* Doanh thu hôm nay */}
        <div className="dash-kpi-card">
          <div className="dash-kpi-info">
            <span className="dash-kpi-label">Doanh Thu Hôm Nay</span>
            <div className="dash-kpi-value" style={{ color: 'var(--mgmt-accent, #2563EB)' }}>
              {formatCurrency(report?.todayRevenue || 0)}
            </div>
            <div className="dash-kpi-badge" style={{ color: '#2563EB' }}>
              <PackageCheck size={14} />
              <span>{report?.todayOrdersCount || 0} đơn đã tiếp nhận xử lý</span>
            </div>
          </div>
          <div className="dash-kpi-icon-box emerald">
            <TrendingUp size={24} />
          </div>
        </div>

        {/* Khách hàng */}
        <div className="dash-kpi-card">
          <div className="dash-kpi-info">
            <span className="dash-kpi-label">Tổng Khách Hàng Đăng Ký</span>
            <div className="dash-kpi-value">
              {report?.totalCustomers || 0}
            </div>
            <div className="dash-kpi-badge muted">
              <CheckCircle2 size={14} color="#10B981" />
              <span>Đã kích hoạt tài khoản hệ thống</span>
            </div>
          </div>
          <div className="dash-kpi-icon-box amber">
            <Users size={24} />
          </div>
        </div>

        {/* Sản phẩm quà biếu */}
        <div className="dash-kpi-card">
          <div className="dash-kpi-info">
            <span className="dash-kpi-label">Sản Phẩm Quà Biếu Niêm Yết</span>
            <div className="dash-kpi-value">
              {report?.totalProducts || 0}
            </div>
            <div className="dash-kpi-badge" style={{ color: '#7E22CE' }}>
              <Gift size={14} />
              <span>Hộp quà & Giỏ Tết cao cấp</span>
            </div>
          </div>
          <div className="dash-kpi-icon-box purple">
            <ShoppingBag size={24} />
          </div>
        </div>
      </div>

      {/* 3. Main Revenue Chart Card */}
      <div className="reports-chart-box">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px', paddingBottom: '16px', marginBottom: '20px', borderBottom: '1px solid var(--mgmt-border, #F1F5F9)' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--mgmt-accent, #2563EB)', display: 'inline-block' }}></span>
              <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)', margin: 0 }}>
                Biểu Đồ Doanh Thu & Số Lượng Đơn 7 Ngày Gần Nhất
              </h3>
            </div>
            <p style={{ fontSize: '11.5px', color: 'var(--mgmt-text-muted, #64748B)', margin: '4px 0 0 0' }}>
              Dữ liệu tăng trưởng doanh số tính theo chu kỳ tuần hiện tại (Đơn vị tính: VNĐ)
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 600 }}>
              <span style={{ width: 12, height: 12, borderRadius: '4px', background: 'var(--mgmt-accent, #2563EB)', display: 'inline-block' }}></span>
              <span>Doanh thu ngày</span>
            </div>
            <div style={{ padding: '4px 10px', borderRadius: '8px', background: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0', fontWeight: 700 }}>
              Đỉnh tuần: {bestDay?.day || 'T7'} ({formatCurrency(bestDay?.revenue || 0)})
            </div>
          </div>
        </div>

        {/* Visual Bar Chart Grid */}
        <div className="reports-chart-grid">
          {/* Chart Column */}
          <div>
            <div className="reports-bars-wrapper">
              {chartItems.map((item, idx) => {
                const heightPercent = Math.max(14, Math.round((item.revenue / maxRevenue) * 100));
                const isHovered = hoveredDay === idx;
                const isBest = bestDay?.day === item.day;

                return (
                  <div
                    key={idx}
                    onMouseEnter={() => setHoveredDay(idx)}
                    onMouseLeave={() => setHoveredDay(null)}
                    className="reports-bar-col"
                  >
                    {/* Tooltip text above bar */}
                    <div style={{ textAlign: 'center', transition: 'all 0.15s ease', transform: isHovered ? 'scale(1.08)' : 'scale(1)' }}>
                      <span style={{ fontSize: '11px', fontFamily: 'monospace', fontWeight: 800, color: isBest ? 'var(--mgmt-accent, #2563EB)' : 'var(--mgmt-text-main, #0F172A)', display: 'block' }}>
                        {(item.revenue / 1000000).toFixed(1)}M
                      </span>
                      <span style={{ fontSize: '10px', color: 'var(--mgmt-text-muted, #64748B)', display: 'block', fontWeight: 500 }}>
                        {item.orders || 0} đơn
                      </span>
                    </div>

                    {/* Bar visual */}
                    <div
                      style={{
                        height: `${heightPercent}%`,
                        background: isBest
                          ? 'linear-gradient(180deg, var(--mgmt-accent, #2563EB) 0%, var(--mgmt-navy, #1E3A8A) 100%)'
                          : 'linear-gradient(180deg, #93C5FD 0%, #3B82F6 100%)'
                      }}
                      className={`reports-bar-inner ${isBest ? 'best' : ''}`}
                    />

                    {/* Day label */}
                    <span style={{
                      fontSize: '12px',
                      fontWeight: isBest ? 900 : 700,
                      color: isBest ? 'var(--mgmt-accent, #2563EB)' : 'var(--mgmt-text-muted, #64748B)'
                    }}>
                      {item.day}
                    </span>
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', paddingTop: '10px' }}>
              <span>Dữ liệu chu kỳ 7 ngày gần nhất</span>
              <span>Cập nhật tự động từ cơ sở dữ liệu</span>
            </div>
          </div>

          {/* Quick Stats Sidebar */}
          <div className="reports-sidebar-summary">
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', paddingBottom: '8px', borderBottom: '1px solid var(--mgmt-border, #E2E8F0)' }}>
              <Sparkles size={16} color="#D97706" />
              <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)' }}>
                Chỉ Số Hiệu Suất Tuần
              </span>
            </div>

            <div className="reports-sidebar-item">
              <span className="reports-sidebar-label">Tổng doanh thu 7 ngày:</span>
              <div className="reports-sidebar-val" style={{ color: 'var(--mgmt-accent, #2563EB)' }}>
                {formatCurrency(total7DayRevenue)}
              </div>
            </div>

            <div className="reports-sidebar-item">
              <span className="reports-sidebar-label">Doanh thu trung bình / ngày:</span>
              <div className="reports-sidebar-val" style={{ color: '#059669' }}>
                {formatCurrency(avgDailyRevenue)}
              </div>
            </div>

            <div className="reports-sidebar-item">
              <span className="reports-sidebar-label">Tỷ lệ hoàn tất đơn hàng:</span>
              <div className="reports-sidebar-val" style={{ color: '#4F46E5' }}>
                98.6% Thành công
              </div>
            </div>

            <div style={{ paddingTop: '8px', borderTop: '1px solid var(--mgmt-border, #E2E8F0)' }}>
              <Link
                to="/admin/orders"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-accent, #2563EB)', textDecoration: 'none' }}
              >
                <span>Xem danh sách đơn hàng</span>
                <ChevronRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Bottom Section: Popular Products & Payment Breakdown */}
      <div className="reports-bottom-grid">
        {/* Top 5 Best-Selling Gift Sets */}
        <div style={{
          background: 'var(--mgmt-card-bg, #FFFFFF)',
          border: '1px solid var(--mgmt-border, #E2E8F0)',
          borderRadius: '18px',
          padding: '20px 22px',
          boxShadow: 'var(--mgmt-shadow)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '14px', marginBottom: '16px', borderBottom: '1px solid var(--mgmt-border, #F1F5F9)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Award size={18} color="#D97706" />
              <h3 style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)', margin: 0 }}>
                Sản Phẩm & Hộp Quà Tết Bán Chạy Nhất
              </h3>
            </div>
            <Link to="/admin/products" style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-accent, #2563EB)', textDecoration: 'none' }}>
              Quản lý kho quà
            </Link>
          </div>

          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Sản phẩm quà biếu</th>
                  <th>Danh mục</th>
                  <th style={{ textAlign: 'right' }}>Đơn giá</th>
                  <th style={{ textAlign: 'center' }}>Đánh giá</th>
                  <th style={{ textAlign: 'right' }}>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {(!report?.popularProducts || report.popularProducts.length === 0) ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '30px', textAlign: 'center', color: 'var(--mgmt-text-muted, #64748B)' }}>
                      Chưa có dữ liệu sản phẩm bán chạy.
                    </td>
                  </tr>
                ) : (
                  report.popularProducts.map((p, idx) => (
                    <tr key={p._id || idx}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          {p.images && p.images[0] ? (
                            <img
                              src={p.images[0]}
                              alt={p.name}
                              style={{ width: '36px', height: '36px', borderRadius: '8px', objectFit: 'cover', border: '1px solid var(--mgmt-border, #E2E8F0)', flexShrink: 0 }}
                            />
                          ) : (
                            <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#FEF3C7', color: '#B45309', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '11px', flexShrink: 0 }}>
                              SOL
                            </div>
                          )}
                          <span style={{ fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)' }}>
                            {p.name}
                          </span>
                        </div>
                      </td>
                      <td style={{ color: 'var(--mgmt-text-muted, #64748B)', whiteSpace: 'nowrap' }}>
                        {p.category?.name || 'Giỏ Quà Tết'}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 800, fontFamily: 'monospace', color: 'var(--mgmt-text-main, #0F172A)', whiteSpace: 'nowrap' }}>
                        {formatCurrency(p.price || 0)}
                      </td>
                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <span style={{ padding: '2px 8px', borderRadius: '999px', background: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A', fontSize: '11px', fontWeight: 700 }}>
                          ★ {p.rating || 5.0} ({p.reviewsCount || 0})
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <span style={{ padding: '2px 8px', borderRadius: '999px', background: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0', fontSize: '10.5px', fontWeight: 700 }}>
                          Còn hàng
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Operational Overview & Payment Methods */}
        <div style={{
          background: 'var(--mgmt-card-bg, #FFFFFF)',
          border: '1px solid var(--mgmt-border, #E2E8F0)',
          borderRadius: '18px',
          padding: '20px 22px',
          boxShadow: 'var(--mgmt-shadow)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingBottom: '14px', marginBottom: '16px', borderBottom: '1px solid var(--mgmt-border, #F1F5F9)' }}>
            <CreditCard size={18} color="var(--mgmt-accent, #2563EB)" />
            <h3 style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)', margin: 0 }}>
              Phương Thức Thanh Toán
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ padding: '12px', borderRadius: '12px', background: 'var(--mgmt-bg, #F8FAFC)', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)' }}>Chuyển khoản VietQR Pro</span>
                <span style={{ fontFamily: 'monospace', fontSize: '12px', fontWeight: 800, color: '#1D4ED8' }}>68%</span>
              </div>
              <div style={{ width: '100%', height: '6px', background: '#E2E8F0', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{ width: '68%', height: '100%', background: '#2563EB', borderRadius: '999px' }}></div>
              </div>
            </div>

            <div style={{ padding: '12px', borderRadius: '12px', background: 'var(--mgmt-bg, #F8FAFC)', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)' }}>Thanh toán khi nhận (COD)</span>
                <span style={{ fontFamily: 'monospace', fontSize: '12px', fontWeight: 800, color: '#047857' }}>24%</span>
              </div>
              <div style={{ width: '100%', height: '6px', background: '#E2E8F0', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{ width: '24%', height: '100%', background: '#059669', borderRadius: '999px' }}></div>
              </div>
            </div>

            <div style={{ padding: '12px', borderRadius: '12px', background: 'var(--mgmt-bg, #F8FAFC)', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)' }}>Thẻ Visa / MasterCard</span>
                <span style={{ fontFamily: 'monospace', fontSize: '12px', fontWeight: 800, color: '#7E22CE' }}>8%</span>
              </div>
              <div style={{ width: '100%', height: '6px', background: '#E2E8F0', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{ width: '8%', height: '100%', background: '#9333EA', borderRadius: '999px' }}></div>
              </div>
            </div>

            <div style={{ padding: '12px 14px', borderRadius: '12px', background: '#FEF3C7', border: '1px solid #FDE68A', marginTop: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '11.5px', color: '#92400E', marginBottom: '4px' }}>
                <Sparkles size={14} color="#D97706" />
                <span>Mẹo tối ưu doanh số Tết:</span>
              </div>
              <p style={{ fontSize: '11px', color: '#78350F', margin: 0, lineHeight: 1.5 }}>
                Đơn hàng chuyển khoản VietQR tự động xác nhận giúp giảm 40% thời gian xử lý và đóng gói quà biếu.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemReports;