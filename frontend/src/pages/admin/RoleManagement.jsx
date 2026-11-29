import React, { useState, useEffect } from 'react';
import { userApi } from '../../api/user.api';
import ManagementTable from '../../components/management/ManagementTable';
import Loading from '../../components/common/Loading';
import { Shield } from 'lucide-react';

const RoleManagement = () => {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    userApi.getRoles()
      .then(res => setRoles(res.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const columns = [
    {
      header: 'Tên vai trò',
      accessor: 'displayName',
      render: (r) => (
        <div>
          <span className="font-bold text-white text-sm">{r.displayName}</span>
          <span className="font-mono text-pink-400 text-xs block">({r.name})</span>
        </div>
      )
    },
    { header: 'Mô tả vai trò', accessor: 'description' },
    {
      header: 'Số quyền hạn',
      accessor: 'permissions',
      render: (r) => (
        <span className="px-2 py-0.5 rounded-full text-xs bg-white/10 text-white font-mono font-bold">
          {r.permissions?.length || 0} quyền
        </span>
      )
    },
    {
      header: 'Hệ thống',
      accessor: 'isSystem',
      render: (r) => (
        <span className="text-xs text-emerald-400 font-semibold">
          {r.isSystem ? 'Mặc định cốt lõi' : 'Tùy chỉnh'}
        </span>
      )
    }
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-white">Quản Trị Vai Trò & Phân Bổ Chức Danh</h1>
        <p className="text-xs text-slate-400 mt-1">Hệ thống phân cấp 4 vai trò chính: Admin, Manager, Staff, Customer</p>
      </div>

      <div className="mgmt-card">
        {loading ? <Loading text="Đang tải vai trò..." /> : <ManagementTable columns={columns} data={roles} />}
      </div>
    </div>
  );
};

export default RoleManagement;
