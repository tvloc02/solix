import React from 'react';

const Loading = ({ text = 'Đang tải dữ liệu...' }) => {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-400">
      <div className="w-10 h-10 border-4 border-pink-500/20 border-t-pink-500 rounded-full animate-spin" />
      <p className="text-sm font-medium">{text}</p>
    </div>
  );
};

export default Loading;
