import React, { useState, useEffect } from 'react';
import { reportApi } from '../../api/report.api';
import { formatCurrency } from '../../utils/formatCurrency';
import Loading from '../../components/common/Loading';
import { TrendingUp, DollarSign, ShoppingCart, Award } from 'lucide-react';

const SystemReports = () => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportApi.getOverview()
      .then(res => setReport(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading text="Đang tổng hợp số liệu báo cáo..." />;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-white">Báo Cáo Toàn Diện Hoạt Động & Tài Chính</h1>
        <p className="text-xs text-slate-400 mt-1">Phân tích tăng trưởng doanh thu và hiệu suất bán hàng 7 ngày gần nhất</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="mgmt-card">
          <span className="text-xs font-bold text-slate-400 uppercase">Doanh thu tháng này</span>
          <div className="text-2xl font-extrabold text-white mt-1 font-display">
            {formatCurrency(report?.monthRevenue || 0)}
          </div>
          <span className="text-xs text-emerald-400 mt-2 block font-semibold">
            {report?.monthOrdersCount || 0} đơn hàng thành công
          </span>
        </div>

        <div className="mgmt-card">
          <span className="text-xs font-bold text-slate-400 uppercase">Doanh thu hôm nay</span>
          <div className="text-2xl font-extrabold text-[#38bdf8] mt-1 font-display">
            {formatCurrency(report?.todayRevenue || 0)}
          </div>
          <span className="text-xs text-pink-400 mt-2 block font-semibold">
            {report?.todayOrdersCount || 0} đơn đã tiếp nhận
          </span>
        </div>

        <div className="mgmt-card">
          <span className="text-xs font-bold text-slate-400 uppercase">Tổng số lượng khách</span>
          <div className="text-2xl font-extrabold text-white mt-1 font-display">
            {report?.totalCustomers || 0} thành viên
          </div>
          <span className="text-xs text-slate-400 mt-2 block">
            {report?.totalProducts || 0} món ăn đang phục vụ
          </span>
        </div>
      </div>

      {/* Visual Bar Chart */}
      <div className="mgmt-card mb-8">
        <h3 className="text-base font-bold text-white mb-6">Biểu đồ doanh thu 7 ngày gần nhất (VNĐ)</h3>
        <div className="h-48 flex items-end justify-between gap-4 pt-6 px-4">
          {report?.chartData?.map((item, idx) => {
            const heightPercent = Math.min(100, Math.round((item.revenue / 7000000) * 100));
            return (
              <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-[11px] font-mono font-bold text-pink-400">
                  {(item.revenue / 1000000).toFixed(1)}M
                </span>
                <div
                  style={{ height: `${heightPercent}%` }}
                  className="w-full max-w-[48px] bg-gradient-to-t from-blue-600 via-pink-600 to-rose-400 rounded-t-xl transition-all duration-500 shadow-lg shadow-pink-500/20"
                />
                <span className="text-xs font-bold text-slate-400">{item.day}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SystemReports;
