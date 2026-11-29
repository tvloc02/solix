import React, { useState, useEffect } from 'react';
import { userApi } from '../../api/user.api';
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader';
import ActionButton from '../../components/common/ActionButton';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Loading from '../../components/common/Loading';
import { formatDate } from '../../utils/formatDate';
import {
  Users, Plus, Edit, Trash2, Eye, Lock, Unlock,
  Search, FileText, Download, Upload, Lightbulb,
  Check, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  Shield, UserCheck, Phone, Mail, MapPin, Calendar, Clock
} from 'lucide-react';

const AccountManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [editingUser, setEditingUser] = useState(null);

  // Filters & Search & Selection
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);

  // Form state
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'staff',
    status: 'active',
    phone: '',
    address: ''
  });

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = {
        page: currentPage,
        limit: pageSize,
        search: searchTerm || undefined,
        role: roleFilter !== 'all' ? roleFilter : undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined
      };
      const res = await userApi.getUsers(params);
      const items = res.data?.items || [];
      setUsers(items);
      setTotalCount(res.data?.total || items.length);
    } catch (err) {
      console.error('Lỗi khi tải danh sách người dùng:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [currentPage, pageSize, roleFilter, statusFilter]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
      fetchUsers();
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const handleOpenCreate = () => {
    setEditingUser(null);
    setForm({
      name: '',
      email: '',
      password: '',
      role: 'staff',
      status: 'active',
      phone: '',
      address: ''
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (u) => {
    setEditingUser(u);
    setForm({
      name: u.name || '',
      email: u.email || '',
      password: '',
      role: u.role || 'staff',
      status: u.status || 'active',
      phone: u.phone || '',
      address: u.address || ''
    });
    setModalOpen(true);
  };

  const handleViewDetail = (u) => {
    setSelectedUser(u);
    setDetailModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingUser) {
        const updateData = { ...form };
        if (!updateData.password) delete updateData.password;
        await userApi.update(editingUser._id, updateData);
      } else {
        await userApi.create(form);
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err) {
      alert(err.message || 'Lưu tài khoản thất bại');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await userApi.delete(deleteId);
      setDeleteId(null);
      fetchUsers();
    } catch (err) {
      alert(err.message || 'Xóa tài khoản thất bại');
    }
  };

  const handleToggleStatus = async (u) => {
    const nextStatus = u.status === 'active' ? 'inactive' : 'active';
    try {
      await userApi.update(u._id, { status: nextStatus });
      fetchUsers();
    } catch (err) {
      alert('Không thể cập nhật trạng thái: ' + err.message);
    }
  };

  // Checkbox selection
  const toggleSelectAll = () => {
    if (selectedIds.length === users.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(users.map((u) => u._id));
    }
  };

  const toggleSelectOne = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // Pagination calculation
  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  // Render role badge with theme harmony
  const renderRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return (
          <span style={{
            display: 'inline-block',
            padding: '3px 10px',
            borderRadius: '9999px',
            fontSize: '10.5px',
            fontWeight: 800,
            background: '#FFE4E6',
            color: '#BE123C',
            border: '1px solid #FDA4AF'
          }}>
            Quản trị viên
          </span>
        );
      case 'manager':
        return (
          <span style={{
            display: 'inline-block',
            padding: '3px 10px',
            borderRadius: '9999px',
            fontSize: '10.5px',
            fontWeight: 800,
            background: '#FEF3C7',
            color: '#B45309',
            border: '1px solid #FCD34D'
          }}>
            Quản lý cửa hàng
          </span>
        );
      case 'staff':
        return (
          <span style={{
            display: 'inline-block',
            padding: '3px 10px',
            borderRadius: '9999px',
            fontSize: '10.5px',
            fontWeight: 800,
            background: 'var(--mgmt-accent-subtle, #EFF6FF)',
            color: 'var(--mgmt-accent, #2563EB)',
            border: '1px solid var(--mgmt-border, #BFDBFE)'
          }}>
            Nhân viên
          </span>
        );
      case 'customer':
      default:
        return (
          <span style={{
            display: 'inline-block',
            padding: '3px 10px',
            borderRadius: '9999px',
            fontSize: '10.5px',
            fontWeight: 700,
            background: '#F1F5F9',
            color: '#475569',
            border: '1px solid #CBD5E1'
          }}>
            Khách hàng
          </span>
        );
    }
  };

  // Render status badge
  const renderStatusBadge = (status) => {
    const isActive = status === 'active';
    return (
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '3px 10px',
        borderRadius: '9999px',
        fontSize: '10.5px',
        fontWeight: 700,
        background: isActive ? '#DCFCE7' : '#F1F5F9',
        color: isActive ? '#15803D' : '#64748B',
        border: `1px solid ${isActive ? '#86EFAC' : '#CBD5E1'}`
      }}>
        <Check size={11} strokeWidth={2.5} />
        <span>{isActive ? 'Hoạt động' : 'Tạm khóa'}</span>
      </span>
    );
  };

  return (
    <div>
      {/* 1. Header chuẩn phong cách DEM */}
      <PageHeader
        title="Quản Lý Tài Khoản Người Dùng"
        icon={Users}
        actions={
          <>
            <PageHeaderButton
              variant="secondary"
              icon={FileText}
              label="File mẫu"
              onClick={() => alert('Đang tạo và tải file mẫu danh sách người dùng Excel...')}
            />
            <PageHeaderButton
              variant="secondary"
              icon={Download}
              label="Export"
              onClick={() => alert('Đã xuất danh sách tài khoản ra file Excel!')}
            />
            <PageHeaderButton
              variant="secondary"
              icon={Upload}
              label="Import Excel"
              onClick={() => alert('Chọn file Excel để nhập danh sách tài khoản')}
            />
            <PageHeaderButton
              variant="primary"
              icon={Plus}
              label="Thêm người dùng"
              onClick={handleOpenCreate}
            />
            <button
              type="button"
              onClick={() => alert('Trợ lý: Quản lý đầy đủ phân quyền Admin, Quản lý, Nhân viên và Khách hàng.')}
              title="Trợ lý gợi ý"
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '12px',
                background: 'var(--mgmt-card-bg, #FFFFFF)',
                border: '1px solid var(--mgmt-border, #CBD5E1)',
                color: 'var(--mgmt-accent, #2563EB)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
              }}
            >
              <Lightbulb size={17} />
            </button>
          </>
        }
      />

      {/* 2. Thẻ Tìm Kiếm & Bộ Lọc chuẩn DEM */}
      <div
        style={{
          background: 'var(--mgmt-card-bg, #FFFFFF)',
          borderRadius: '16px',
          border: '1px solid var(--mgmt-border, #E2E8F0)',
          padding: '16px 20px',
          marginBottom: '18px',
          boxShadow: 'var(--mgmt-shadow-sm)'
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '14px' }}>
          {/* Ô tìm kiếm bên trái */}
          <div style={{ position: 'relative', flex: '1 1 300px', minWidth: '240px' }}>
            <Search
              size={16}
              style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--mgmt-text-muted, #94A3B8)' }}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo tên, email, số điện thoại..."
              style={{
                width: '100%',
                padding: '9px 12px 9px 36px',
                borderRadius: '12px',
                border: '1px solid var(--mgmt-border, #CBD5E1)',
                fontSize: '12.5px',
                background: 'var(--mgmt-card-bg, #FFFFFF)',
                color: 'var(--mgmt-text-main, #0F172A)',
                outline: 'none',
                transition: 'border 0.15s'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = 'var(--mgmt-accent, #2563EB)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'var(--mgmt-border, #CBD5E1)';
              }}
            />
          </div>

          {/* Bộ lọc bên phải */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
            {/* Lọc vai trò */}
            <select
              value={roleFilter}
              onChange={(e) => { setRoleFilter(e.target.value); setCurrentPage(1); }}
              style={{
                padding: '8px 12px',
                borderRadius: '11px',
                border: '1px solid var(--mgmt-border, #CBD5E1)',
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--mgmt-text-main, #334155)',
                background: 'var(--mgmt-card-bg, #FFFFFF)',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="all">Tất cả vai trò</option>
              <option value="admin">Quản trị viên (Admin)</option>
              <option value="manager">Quản lý (Manager)</option>
              <option value="staff">Nhân viên (Staff)</option>
              <option value="customer">Khách hàng (Customer)</option>
            </select>

            {/* Lọc trạng thái */}
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
              style={{
                padding: '8px 12px',
                borderRadius: '11px',
                border: '1px solid var(--mgmt-border, #CBD5E1)',
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--mgmt-text-main, #334155)',
                background: 'var(--mgmt-card-bg, #FFFFFF)',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang hoạt động</option>
              <option value="inactive">Đang tạm khóa</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. BẢNG DỮ LIỆU CHUẨN DEM CÓ CỘT DỌC VÀ DÃY ACTION BUTTON ĐỒNG MÀU */}
      <div
        style={{
          background: 'var(--mgmt-card-bg, #FFFFFF)',
          borderRadius: '18px',
          border: '1px solid var(--mgmt-border, #E2E8F0)',
          overflow: 'hidden',
          boxShadow: 'var(--mgmt-shadow)',
          marginBottom: '20px'
        }}
      >
        {loading ? (
          <div style={{ padding: '50px' }}>
            <Loading text="Đang tải danh sách tài khoản..." />
          </div>
        ) : users.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--mgmt-text-muted, #64748B)', fontSize: '13px' }}>
            Không tìm thấy người dùng nào phù hợp với bộ lọc.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12.5px' }}>
              <thead>
                <tr style={{
                  background: 'var(--mgmt-accent-subtle, #F8FAFC)',
                  borderBottom: '1px solid var(--mgmt-border, #E2E8F0)',
                  color: 'var(--mgmt-navy, #1E3A8A)',
                  fontWeight: 800,
                  fontSize: '11px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.4px'
                }}>
                  <th style={{ padding: '14px 12px', textAlign: 'center', width: '44px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                    <input
                      type="checkbox"
                      checked={selectedIds.length > 0 && selectedIds.length === users.length}
                      onChange={toggleSelectAll}
                      style={{ cursor: 'pointer', borderRadius: '4px' }}
                    />
                  </th>
                  <th style={{ padding: '14px 12px', textAlign: 'center', width: '50px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>STT</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Người Dùng</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Liên Hệ</th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Vai Trò</th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Trạng Thái</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Địa Chỉ / Khu Vực</th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Ngày Tạo</th>
                  <th style={{ padding: '14px 18px', textAlign: 'center', minWidth: '170px' }}>Thao Tác</th>
                </tr>
              </thead>

              <tbody>
                {users.map((u, index) => {
                  const isChecked = selectedIds.includes(u._id);
                  const stt = (currentPage - 1) * pageSize + index + 1;
                  const isLocked = u.status === 'inactive' || u.status === 'banned';

                  return (
                    <tr
                      key={u._id}
                      style={{
                        borderBottom: '1px solid var(--mgmt-border, #F1F5F9)',
                        background: isChecked ? 'var(--mgmt-accent-subtle, #EFF6FF)' : 'var(--mgmt-card-bg, #FFFFFF)',
                        transition: 'background 0.15s ease'
                      }}
                    >
                      {/* Checkbox */}
                      <td style={{ padding: '12px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOne(u._id)}
                          style={{ cursor: 'pointer', borderRadius: '4px' }}
                        />
                      </td>

                      {/* STT */}
                      <td style={{ padding: '12px', textAlign: 'center', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 600, borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        {stt}
                      </td>

                      {/* Người dùng: Avatar + Họ tên + Email */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <img
                            src={u.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                            alt={u.name}
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '12px',
                              objectFit: 'cover',
                              border: '1.5px solid var(--mgmt-border, #CBD5E1)',
                              flexShrink: 0
                            }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', fontSize: '13px' }}>
                              {u.name}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', marginTop: '1px' }}>
                              {u.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Liên hệ (Số điện thoại) */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)', color: 'var(--mgmt-text-main, #334155)', fontWeight: 600 }}>
                        {u.phone || <span style={{ color: 'var(--mgmt-text-muted, #94A3B8)', fontStyle: 'italic' }}>Chưa cập nhật</span>}
                      </td>

                      {/* Vai trò */}
                      <td style={{ padding: '12px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        {renderRoleBadge(u.role)}
                      </td>

                      {/* Trạng thái */}
                      <td style={{ padding: '12px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        {renderStatusBadge(u.status || 'active')}
                      </td>

                      {/* Địa chỉ / Khu vực */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)', color: 'var(--mgmt-text-muted, #64748B)', maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {u.address || 'N/A'}
                      </td>

                      {/* Ngày tạo */}
                      <td style={{ padding: '12px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)', color: 'var(--mgmt-text-muted, #64748B)', fontSize: '11.5px' }}>
                        {formatDate(u.createdAt, false)}
                      </td>

                      {/* Cột Thao tác: Dãy ActionButton chuẩn DEM */}
                      <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <ActionButton
                            icon={Eye}
                            title="Xem chi tiết hồ sơ"
                            variant="view"
                            size="sm"
                            inline
                            onClick={() => handleViewDetail(u)}
                          />

                          <ActionButton
                            icon={Edit}
                            title="Chỉnh sửa thông tin"
                            variant="edit"
                            size="sm"
                            inline
                            onClick={() => handleOpenEdit(u)}
                          />

                          <ActionButton
                            icon={isLocked ? Lock : Unlock}
                            title={isLocked ? 'Mở khóa tài khoản' : 'Tạm khóa tài khoản'}
                            variant="lock"
                            size="sm"
                            inline
                            onClick={() => handleToggleStatus(u)}
                          />

                          <ActionButton
                            icon={Trash2}
                            title={u.role === 'admin' ? 'Không thể xóa tài khoản Quản trị viên tối cao' : 'Xóa tài khoản này'}
                            variant="delete"
                            size="sm"
                            inline
                            disabled={u.role === 'admin'}
                            onClick={u.role === 'admin' ? undefined : () => setDeleteId(u._id)}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 4. Thanh Phân Trang Chuẩn DEM */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            borderTop: '1px solid var(--mgmt-border, #E2E8F0)',
            background: 'var(--mgmt-card-bg, #FFFFFF)',
            fontSize: '12px',
            gap: '12px'
          }}
        >
          {/* Bên trái: Số lượng bản ghi */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--mgmt-text-muted, #64748B)' }}>
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
              style={{
                padding: '4px 8px',
                borderRadius: '8px',
                border: '1px solid var(--mgmt-border, #CBD5E1)',
                background: 'var(--mgmt-card-bg, #FFFFFF)',
                fontSize: '11.5px',
                fontWeight: 600,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
            <span>Tổng số: <strong style={{ color: 'var(--mgmt-text-main, #0F172A)' }}>{totalCount}</strong> tài khoản.</span>
          </div>

          {/* Bên phải: Nút phân trang */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                border: '1px solid var(--mgmt-border, #CBD5E1)',
                background: 'var(--mgmt-card-bg, #FFFFFF)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                opacity: currentPage === 1 ? 0.4 : 1,
                color: 'var(--mgmt-text-muted, #64748B)'
              }}
            >
              <ChevronsLeft size={14} />
            </button>

            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                border: '1px solid var(--mgmt-border, #CBD5E1)',
                background: 'var(--mgmt-card-bg, #FFFFFF)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                opacity: currentPage === 1 ? 0.4 : 1,
                color: 'var(--mgmt-text-muted, #64748B)'
              }}
            >
              <ChevronLeft size={14} />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
              .map((page, idx, arr) => (
                <React.Fragment key={page}>
                  {idx > 0 && arr[idx - 1] !== page - 1 && (
                    <span style={{ padding: '0 4px', color: 'var(--mgmt-text-muted, #94A3B8)' }}>...</span>
                  )}
                  <button
                    onClick={() => setCurrentPage(page)}
                    style={{
                      minWidth: '30px',
                      height: '30px',
                      padding: '0 6px',
                      borderRadius: '8px',
                      border: page === currentPage ? '1.5px solid var(--mgmt-accent, #2563EB)' : '1px solid var(--mgmt-border, #CBD5E1)',
                      background: page === currentPage ? 'var(--mgmt-accent, #2563EB)' : 'var(--mgmt-card-bg, #FFFFFF)',
                      color: page === currentPage ? '#FFFFFF' : 'var(--mgmt-text-main, #334155)',
                      fontWeight: 700,
                      fontSize: '12px',
                      cursor: 'pointer'
                    }}
                  >
                    {page}
                  </button>
                </React.Fragment>
              ))}

            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                border: '1px solid var(--mgmt-border, #CBD5E1)',
                background: 'var(--mgmt-card-bg, #FFFFFF)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                opacity: currentPage === totalPages ? 0.4 : 1,
                color: 'var(--mgmt-text-muted, #64748B)'
              }}
            >
              <ChevronRight size={14} />
            </button>

            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                border: '1px solid var(--mgmt-border, #CBD5E1)',
                background: 'var(--mgmt-card-bg, #FFFFFF)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                opacity: currentPage === totalPages ? 0.4 : 1,
                color: 'var(--mgmt-text-muted, #64748B)'
              }}
            >
              <ChevronsRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Modal Thêm / Chỉnh Sửa Người Dùng */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? 'Cập Nhật Thông Tin Tài Khoản' : 'Thêm Tài Khoản Người Dùng Mới'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Họ và tên"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Nhập họ và tên đầy đủ..."
            required
          />
          <Input
            label="Email đăng nhập"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="example@solix.vn"
            required
          />
          <Input
            label={editingUser ? 'Mật khẩu mới (bỏ trống nếu giữ nguyên)' : 'Mật khẩu khởi tạo'}
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Tối thiểu 6 ký tự..."
            required={!editingUser}
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--mgmt-text-muted, #475569)', display: 'block', marginBottom: '6px' }}>
                Vai trò hệ thống
              </label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '12px',
                  border: '1px solid var(--mgmt-border, #CBD5E1)',
                  background: 'var(--mgmt-card-bg, #FFFFFF)',
                  color: 'var(--mgmt-text-main, #0F172A)',
                  fontSize: '13px',
                  outline: 'none'
                }}
              >
                <option value="staff">Nhân viên (Staff)</option>
                <option value="manager">Quản lý (Manager)</option>
                <option value="admin">Quản trị viên (Admin)</option>
                <option value="customer">Khách hàng (Customer)</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--mgmt-text-muted, #475569)', display: 'block', marginBottom: '6px' }}>
                Trạng thái tài khoản
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '12px',
                  border: '1px solid var(--mgmt-border, #CBD5E1)',
                  background: 'var(--mgmt-card-bg, #FFFFFF)',
                  color: 'var(--mgmt-text-main, #0F172A)',
                  fontSize: '13px',
                  outline: 'none'
                }}
              >
                <option value="active">Đang hoạt động</option>
                <option value="inactive">Đang tạm khóa</option>
              </select>
            </div>
          </div>

          <Input
            label="Số điện thoại"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="0987654321..."
          />
          <Input
            label="Địa chỉ / Chi nhánh làm việc"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Số nhà, đường, quận/huyện..."
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '16px', borderTop: '1px solid var(--mgmt-border, #E2E8F0)' }}>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Hủy</Button>
            <Button type="submit">
              {editingUser ? 'Lưu thay đổi' : 'Tạo tài khoản'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Xem Chi Tiết Hồ Sơ Người Dùng */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="Thông Tin Chi Tiết Hồ Sơ Người Dùng"
      >
        {selectedUser && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* Header hồ sơ */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', paddingBottom: '16px', borderBottom: '1px solid var(--mgmt-border, #E2E8F0)' }}>
              <img
                src={selectedUser.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                alt={selectedUser.name}
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '16px',
                  objectFit: 'cover',
                  border: '2px solid var(--mgmt-accent, #2563EB)'
                }}
              />
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)' }}>
                  {selectedUser.name}
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                  {renderRoleBadge(selectedUser.role)}
                  {renderStatusBadge(selectedUser.status || 'active')}
                </div>
              </div>
            </div>

            {/* Chi tiết liên hệ */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 700 }}>
                  <Mail size={13} />
                  <span>Email</span>
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px', wordBreak: 'break-all' }}>
                  {selectedUser.email}
                </div>
              </div>

              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 700 }}>
                  <Phone size={13} />
                  <span>Số điện thoại</span>
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px' }}>
                  {selectedUser.phone || 'Chưa cập nhật'}
                </div>
              </div>

              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)', gridColumn: 'span 2' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 700 }}>
                  <MapPin size={13} />
                  <span>Địa chỉ / Chi nhánh phụ trách</span>
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px' }}>
                  {selectedUser.address || 'Chưa cung cấp'}
                </div>
              </div>

              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 700 }}>
                  <Calendar size={13} />
                  <span>Ngày tham gia</span>
                </div>
                <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px' }}>
                  {formatDate(selectedUser.createdAt, true)}
                </div>
              </div>

              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 700 }}>
                  <Clock size={13} />
                  <span>Đăng nhập gần nhất</span>
                </div>
                <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px' }}>
                  {selectedUser.lastLogin ? formatDate(selectedUser.lastLogin, true) : 'Chưa ghi nhận'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '10px' }}>
              <Button onClick={() => setDetailModalOpen(false)}>Đóng</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Xác nhận xóa */}
      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        message="Bạn có chắc chắn muốn xóa tài khoản này khỏi hệ thống không? Hành động này không thể hoàn tác."
      />
    </div>
  );
};

export default AccountManagement;
