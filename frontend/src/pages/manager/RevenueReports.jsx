import React, { useState, useEffect } from 'react';
import { reportApi } from '../../api/report.api';
import { formatCurrency } from '../../utils/formatCurrency';
import Loading from '../../components/common/Loading';

const RevenueReports = () => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportApi.getOverview()
      .then(res => setReport(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading text="Đang tạo báo cáo kinh doanh..." />;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-white">Báo Cáo Doanh Thu & Hiệu Quả Món Ăn</h1>
        <p className="text-xs text-slate-400 mt-1">Phân tích dòng tiền bán lẻ món ăn nhanh tại chi nhánh</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="mgmt-card">
          <h3 className="text-base font-bold text-white mb-4">Các món được yêu thích nhất</h3>
          <div className="space-y-3">
            {report?.popularProducts?.map(p => (
              <div key={p._id} className="flex items-center justify-between py-2 border-b border-white/5 text-xs">
                <div className="flex items-center gap-3">
                  <img src={p.images && p.images[0] ? p.images[0] : ''} alt="" className="w-9 h-9 rounded-xl object-cover bg-slate-900 border border-white/10" />
                  <span className="font-bold text-white">{p.name}</span>
                </div>
                <span className="font-bold text-[#38bdf8]">{formatCurrency(p.price)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mgmt-card">
          <h3 className="text-base font-bold text-white mb-4">Tổng hợp chỉ số tài chính</h3>
          <div className="space-y-4 text-xs">
            <div className="flex justify-between pb-3 border-b border-white/5">
              <span className="text-slate-400">Doanh số hôm nay:</span>
              <span className="text-white font-bold text-sm">{formatCurrency(report?.todayRevenue || 0)}</span>
            </div>
            <div className="flex justify-between pb-3 border-b border-white/5">
              <span className="text-slate-400">Doanh số luỹ kế tháng:</span>
              <span className="text-emerald-400 font-bold text-sm">{formatCurrency(report?.monthRevenue || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Tổng số đơn hoàn tất:</span>
              <span className="text-pink-400 font-bold text-sm">{report?.totalOrders || 0} đơn</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RevenueReports;
