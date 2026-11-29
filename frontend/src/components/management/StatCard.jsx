import React from 'react';

const StatCard = ({ title, value, subtitle, icon: Icon, color = 'blue' }) => {
  const colors = {
    blue: 'bg-blue-50 text-[#2563EB] border-blue-200',
    navy: 'bg-indigo-50 text-[#1E3A8A] border-indigo-200',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    amber: 'bg-amber-50 text-amber-600 border-amber-200',
    pink: 'bg-blue-50 text-[#2563EB] border-blue-200'
  };

  return (
    <div className="stat-card">
      <div>
        <span className="stat-title">{title}</span>
        <div className="stat-val">{value}</div>
        {subtitle && <span className="stat-subtitle">{subtitle}</span>}
      </div>
      {Icon && (
        <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${colors[color] || colors.blue}`}>
          <Icon className="w-6 h-6" />
        </div>
      )}
    </div>
  );
};

export default StatCard;
