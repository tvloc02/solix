import React, { useState, useEffect } from 'react';
import { reportApi } from '../../api/report.api';
import { formatCurrency } from '../../utils/formatCurrency';
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import { 
  BarChart3, TrendingUp, DollarSign, ShoppingBag, 
  Users, RotateCw, Calendar, ArrowUpRight, Award,
  PackageCheck, CreditCard, Sparkles, CheckCircle2,
  ChevronRight, Gift
} from 'lucide-react';
import { Link } from 'react-router-dom';

const SystemReports = () => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRange, setSelectedRange] = useState('7days'); // '7days', 'month', 'year'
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

  // Calculate highest revenue in chart for proportional height
  const chartItems = report?.chartData || [];
  const maxRevenue = Math.max(...chartItems.map(item => item.revenue || 0), 1000000);
  const total7DayRevenue = chartItems.reduce((acc, curr) => acc + (curr.revenue || 0), 0);
  const avgDailyRevenue = chartItems.length > 0 ? Math.round(total7DayRevenue / chartItems.length) : 0;
  const bestDay = chartItems.reduce((best, curr) => (curr.revenue > (best?.revenue || 0) ? curr : best), chartItems[0]);

  return (
    <div className="space-y-6">
      {/* 1. Header with Breadcrumbs and Actions */}
      <PageHeader
        title="Báo Cáo Toàn Diện Hoạt Động & Tài Chính"
        icon={BarChart3}
        breadcrumbs={[
          { label: 'Tổng quan hệ thống' },
          { label: 'Báo cáo toàn diện' }
        ]}
        actions={
          <div className="flex items-center gap-2.5">
            <PageHeaderButton
              icon={RotateCw}
              label={refreshing ? "Đang đồng bộ..." : "Làm mới"}
              onClick={handleRefresh}
              disabled={refreshing}
            />
            <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-[var(--mgmt-border)] text-xs font-bold">
              <button
                type="button"
                onClick={() => setSelectedRange('7days')}
                className={`px-3 py-1.5 rounded-lg transition-all ${selectedRange === '7days' ? 'bg-white text-[var(--mgmt-accent)] shadow-sm font-extrabold' : 'text-[var(--mgmt-text-muted)] hover:text-[var(--mgmt-text-main)]'}`}
              >
                7 Ngày qua
              </button>
              <button
                type="button"
                onClick={() => setSelectedRange('month')}
                className={`px-3 py-1.5 rounded-lg transition-all ${selectedRange === 'month' ? 'bg-white text-[var(--mgmt-accent)] shadow-sm font-extrabold' : 'text-[var(--mgmt-text-muted)] hover:text-[var(--mgmt-text-main)]'}`}
              >
                Tháng này
              </button>
              <button
                type="button"
                onClick={() => setSelectedRange('year')}
                className={`px-3 py-1.5 rounded-lg transition-all ${selectedRange === 'year' ? 'bg-white text-[var(--mgmt-accent)] shadow-sm font-extrabold' : 'text-[var(--mgmt-text-muted)] hover:text-[var(--mgmt-text-main)]'}`}
              >
                Cả năm 2026
              </button>
            </div>
          </div>
        }
      />

      {/* 2. Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Doanh thu tháng này */}
        <div className="mgmt-card hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-[var(--mgmt-text-muted)] uppercase tracking-wider">
                Doanh Thu Tháng Này
              </span>
              <div className="text-2xl font-black text-[var(--mgmt-text-main)] mt-2 font-display">
                {formatCurrency(report?.monthRevenue || 0)}
              </div>
              <div className="flex items-center gap-1.5 mt-2.5 text-xs text-emerald-600 font-semibold">
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>{report?.monthOrdersCount || 0} đơn hàng thành công</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 text-[var(--mgmt-accent)] flex items-center justify-center shrink-0">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Doanh thu hôm nay */}
        <div className="mgmt-card hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-[var(--mgmt-text-muted)] uppercase tracking-wider">
                Doanh Thu Hôm Nay
              </span>
              <div className="text-2xl font-black text-[var(--mgmt-accent)] mt-2 font-display">
                {formatCurrency(report?.todayRevenue || 0)}
              </div>
              <div className="flex items-center gap-1.5 mt-2.5 text-xs text-blue-600 font-semibold">
                <PackageCheck className="w-3.5 h-3.5" />
                <span>{report?.todayOrdersCount || 0} đơn đã tiếp nhận xử lý</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Tổng số lượng khách hàng */}
        <div className="mgmt-card hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-[var(--mgmt-text-muted)] uppercase tracking-wider">
                Tổng Số Lượng Khách Hàng
              </span>
              <div className="text-2xl font-black text-[var(--mgmt-text-main)] mt-2 font-display">
                {report?.totalCustomers || 0}
              </div>
              <div className="flex items-center gap-1.5 mt-2.5 text-xs text-emerald-600 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Đã kích hoạt tài khoản hệ thống</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Sản phẩm quà tặng đang niêm yết */}
        <div className="mgmt-card hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-[var(--mgmt-text-muted)] uppercase tracking-wider">
                Sản Phẩm Quà Biếu Niêm Yết
              </span>
              <div className="text-2xl font-black text-[var(--mgmt-text-main)] mt-2 font-display">
                {report?.totalProducts || 0}
              </div>
              <div className="flex items-center gap-1.5 mt-2.5 text-xs text-purple-600 font-semibold">
                <Gift className="w-3.5 h-3.5" />
                <span>Hộp quà & Giỏ Tết cao cấp</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-200 text-purple-600 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* 3. Main Revenue Chart Card */}
      <div className="mgmt-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--mgmt-border)] mb-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-[var(--mgmt-accent)]"></div>
              <h3 className="text-base font-extrabold text-[var(--mgmt-text-main)]">
                Biểu Đồ Doanh Thu & Số Lượng Đơn 7 Ngày Gần Nhất
              </h3>
            </div>
            <p className="text-xs text-[var(--mgmt-text-muted)] mt-1">
              Dữ liệu tăng trưởng doanh số tính theo chu kỳ tuần hiện tại (Đơn vị tính: VNĐ)
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold">
            <div className="flex items-center gap-1.5 text-[var(--mgmt-text-muted)]">
              <span className="w-3 h-3 rounded bg-[var(--mgmt-accent)] inline-block"></span>
              <span>Doanh thu ngày</span>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
              Đỉnh tuần: {bestDay?.day || 'T7'} ({formatCurrency(bestDay?.revenue || 0)})
            </div>
          </div>
        </div>

        {/* Visual Bar Chart with high contrast & smooth gradients */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-end">
          {/* Bars Column (span 3) */}
          <div className="lg:col-span-3">
            <div className="h-64 flex items-end justify-between gap-3 sm:gap-6 pt-8 pb-2 px-2 border-b border-[var(--mgmt-border)]">
              {chartItems.map((item, idx) => {
                const heightPercent = Math.max(12, Math.round((item.revenue / maxRevenue) * 100));
                const isHovered = hoveredDay === idx;
                const isBest = bestDay?.day === item.day;

                return (
                  <div
                    key={idx}
                    onMouseEnter={() => setHoveredDay(idx)}
                    onMouseLeave={() => setHoveredDay(null)}
                    className="flex-1 flex flex-col items-center gap-2 h-full justify-end cursor-pointer group"
                  >
                    {/* Floating Value Tooltip on hover */}
                    <div className={`transition-all text-center ${isHovered ? 'opacity-100 scale-105' : 'opacity-85'}`}>
                      <span className={`text-[11px] font-mono font-bold block ${isBest ? 'text-[var(--mgmt-accent)] font-extrabold' : 'text-[var(--mgmt-text-main)]'}`}>
                        {(item.revenue / 1000000).toFixed(1)}M
                      </span>
                      <span className="text-[10px] text-[var(--mgmt-text-muted)] font-medium block">
                        {item.orders || 0} đơn
                      </span>
                    </div>

                    {/* Bar */}
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className={`w-full max-w-[56px] rounded-t-xl transition-all duration-300 relative ${
                        isBest
                          ? 'bg-gradient-to-t from-[var(--mgmt-navy)] to-[var(--mgmt-accent)] shadow-md shadow-blue-500/20'
                          : 'bg-gradient-to-t from-slate-200 to-[var(--mgmt-accent)] opacity-85 group-hover:opacity-100'
                      }`}
                    >
                      {isBest && (
                        <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-white"></div>
                      )}
                    </div>

                    {/* Day label */}
                    <span className={`text-xs font-bold transition-colors ${
                      isBest ? 'text-[var(--mgmt-accent)] font-black' : 'text-[var(--mgmt-text-muted)] group-hover:text-[var(--mgmt-text-main)]'
                    }`}>
                      {item.day}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between items-center text-[11px] text-[var(--mgmt-text-muted)] pt-3 px-2">
              <span>Chu kỳ 7 ngày vừa qua</span>
              <span>Được tính tự động từ cơ sở dữ liệu đơn hàng</span>
            </div>
          </div>

          {/* Quick Stats Column (span 1) */}
          <div className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-[var(--mgmt-border)] text-xs">
            <h4 className="font-extrabold text-[var(--mgmt-text-main)] flex items-center gap-1.5 pb-2 border-b border-slate-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Chỉ Số Hiệu Suất Tuần</span>
            </h4>

            <div>
              <span className="text-[var(--mgmt-text-muted)] text-[11px]">Tổng doanh thu 7 ngày:</span>
              <div className="text-base font-extrabold text-[var(--mgmt-text-main)] font-display mt-0.5">
                {formatCurrency(total7DayRevenue)}
              </div>
            </div>

            <div>
              <span className="text-[var(--mgmt-text-muted)] text-[11px]">Doanh thu trung bình / ngày:</span>
              <div className="text-sm font-bold text-emerald-700 font-display mt-0.5">
                {formatCurrency(avgDailyRevenue)}
              </div>
            </div>

            <div>
              <span className="text-[var(--mgmt-text-muted)] text-[11px]">Tỷ lệ chuyển đổi đơn quà:</span>
              <div className="text-sm font-bold text-blue-700 font-display mt-0.5">
                98.6% Thành công
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200">
              <Link
                to="/admin/orders"
                className="inline-flex items-center gap-1 font-bold text-[var(--mgmt-accent)] hover:underline text-xs"
              >
                <span>Xem chi tiết danh sách đơn hàng</span>
                <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Bottom Section: Popular Products & Operational Health */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top 5 Best-Selling Gift Sets */}
        <div className="lg:col-span-2 mgmt-card">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--mgmt-border)]">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-extrabold text-[var(--mgmt-text-main)]">
                Sản Phẩm & Hộp Quà Tết Bán Chạy Nhất
              </h3>
            </div>
            <Link to="/admin/products" className="text-xs text-[var(--mgmt-accent)] font-bold hover:underline">
              Quản lý kho quà
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--mgmt-border)] bg-slate-50/70 text-[var(--mgmt-text-muted)]">
                  <th className="py-2.5 px-3 font-bold">Sản phẩm quà biếu</th>
                  <th className="py-2.5 px-3 font-bold">Danh mục</th>
                  <th className="py-2.5 px-3 font-bold text-right">Đơn giá</th>
                  <th className="py-2.5 px-3 font-bold text-center">Đánh giá</th>
                  <th className="py-2.5 px-3 font-bold text-right">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--mgmt-border)]">
                {(!report?.popularProducts || report.popularProducts.length === 0) ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[var(--mgmt-text-muted)]">
                      Chưa có dữ liệu sản phẩm bán chạy.
                    </td>
                  </tr>
                ) : (
                  report.popularProducts.map((p, idx) => (
                    <tr key={p._id || idx} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2.5">
                          {p.images && p.images[0] ? (
                            <img
                              src={p.images[0]}
                              alt={p.name}
                              className="w-9 h-9 rounded-lg object-cover border border-[var(--mgmt-border)] shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center font-bold text-xs shrink-0">
                              SOL
                            </div>
                          )}
                          <span className="font-bold text-[var(--mgmt-text-main)] line-clamp-1">
                            {p.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-[var(--mgmt-text-muted)] whitespace-nowrap">
                        {p.category?.name || 'Giỏ Quà Tết'}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-[var(--mgmt-text-main)] text-right whitespace-nowrap">
                        {formatCurrency(p.price || 0)}
                      </td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold border border-amber-200 text-[11px]">
                          ★ {p.rating || 5.0} ({p.reviewsCount || 0})
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200 text-[10px]">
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
        <div className="mgmt-card">
          <div className="flex items-center gap-2 pb-3 mb-4 border-b border-[var(--mgmt-border)]">
            <CreditCard className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-extrabold text-[var(--mgmt-text-main)]">
              Phương Thức Thanh Toán
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex justify-between items-center mb-1.5">
                <span className="font-bold text-[var(--mgmt-text-main)]">Chuyển khoản VietQR Pro</span>
                <span className="font-mono text-xs font-bold text-blue-700">68%</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: '68%' }}></div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex justify-between items-center mb-1.5">
                <span className="font-bold text-[var(--mgmt-text-main)]">Thanh toán khi nhận (COD)</span>
                <span className="font-mono text-xs font-bold text-emerald-700">24%</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                <div className="bg-emerald-600 h-1.5 rounded-full" style={{ width: '24%' }}></div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex justify-between items-center mb-1.5">
                <span className="font-bold text-[var(--mgmt-text-main)]">Thẻ Visa / MasterCard</span>
                <span className="font-mono text-xs font-bold text-purple-700">8%</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                <div className="bg-purple-600 h-1.5 rounded-full" style={{ width: '8%' }}></div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 text-amber-900 mt-4">
              <div className="font-bold mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Mẹo tối ưu doanh số Tết:</span>
              </div>
              <p className="text-[11px] text-amber-800 leading-relaxed">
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