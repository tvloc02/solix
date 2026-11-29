import React from 'react';

const DataTable = ({ columns, data, emptyMessage = 'Chưa có dữ liệu nào.' }) => {
  if (!data || data.length === 0) {
    return (
      <div className="p-8 text-center text-slate-400 border border-white/5 rounded-xl bg-white/[0.02]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="mgmt-table-wrapper">
      <table className="mgmt-table">
        <thead>
          <tr>
            {columns.map((col, index) => (
              <th key={index} style={{ width: col.width || 'auto' }}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIndex) => (
            <tr key={row._id || rowIndex}>
              {columns.map((col, colIndex) => (
                <td key={colIndex}>
                  {col.render ? col.render(row) : row[col.accessor]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default DataTable;
