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
  Shield, Plus, Edit, Trash2, Eye, Lock, Unlock,
  Search, FileText, Download, Upload, Lightbulb,
  Check, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  Phone, Mail, MapPin, Calendar, Clock, Award
} from 'lucide-react';

const ManagerManagement = () => {
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedManager, setSelectedManager] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [editingManager, setEditingManager] = useState(null);

  // Filters & Search & Selection
  const [searchTerm, setSearchTerm] = useState('');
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
    role: 'manager',
    status: 'active',
    phone: '',
    address: ''
  });

  const fetchManagers = async () => {
    setLoading(true);
    try {
      const params = {
        role: 'manager',
        page: currentPage,
        limit: pageSize,
        search: searchTerm || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined
      };
      const res = await userApi.getUsers(params);
      const items = res.data?.items || [];
      setManagers(items);
      setTotalCount(res.data?.total || items.length);
    } catch (err) {
      console.error('Lỗi khi tải danh sách quản lý:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchManagers();
  }, [currentPage, pageSize, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
      fetchManagers();
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const handleOpenCreate = () => {
    setEditingManager(null);
    setForm({
      name: '',
      email: '',
      password: '',
      role: 'manager',
      status: 'active',
      phone: '',
      address: ''
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (m) => {
    setEditingManager(m);
    setForm({
      name: m.name || '',
      email: m.email || '',
      password: '',
      role: 'manager',
      status: m.status || 'active',
      phone: m.phone || '',
      address: m.address || ''
    });
    setModalOpen(true);
  };

  const handleViewDetail = (m) => {
    setSelectedManager(m);
    setDetailModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingManager) {
        const updateData = { ...form };
        if (!updateData.password) delete updateData.password;
        await userApi.update(editingManager._id, updateData);
      } else {
        await userApi.create(form);
      }
      setModalOpen(false);
      fetchManagers();
    } catch (err) {
      alert(err.message || 'Lưu quản lý thất bại');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await userApi.delete(deleteId);
      setDeleteId(null);
      fetchManagers();
    } catch (err) {
      alert(err.message || 'Xóa quản lý thất bại');
    }
  };

  const handleToggleStatus = async (m) => {
    const nextStatus = m.status === 'active' ? 'inactive' : 'active';
    try {
      await userApi.update(m._id, { status: nextStatus });
      fetchManagers();
    } catch (err) {
      alert('Không thể cập nhật trạng thái: ' + err.message);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === managers.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(managers.map((m) => m._id));
    }
  };

  const toggleSelectOne = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize) || 1;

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
        <span>{isActive ? 'Đang điều hành' : 'Tạm dừng'}</span>
      </span>
    );
  };

  return (
    <div>
      {/* 1. Header chuẩn phong cách DEM */}
      <PageHeader
        title="Quản Lý Đội Ngũ Quản Lý Chi Nhánh"
        icon={Shield}
        actions={
          <>
            <PageHeaderButton
              variant="secondary"
              icon={FileText}
              label="File mẫu"
              onClick={() => alert('Đang tạo và tải file mẫu danh sách quản lý Excel...')}
            />
            <PageHeaderButton
              variant="secondary"
              icon={Download}
              label="Export"
              onClick={() => alert('Đã xuất danh sách quản lý ra file Excel!')}
            />
            <PageHeaderButton
              variant="secondary"
              icon={Upload}
              label="Import Excel"
              onClick={() => alert('Chọn file Excel để tải lên danh sách quản lý')}
            />
            <PageHeaderButton
              variant="primary"
              icon={Plus}
              label="Thêm quản lý"
              onClick={handleOpenCreate}
            />
            <button
              type="button"
              onClick={() => alert('Trợ lý: Quản lý các nhân sự cấp cao phụ trách điều phối cửa hàng, thực đơn và nhân viên.')}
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
          <div style={{ position: 'relative', flex: '1 1 300px', minWidth: '240px' }}>
            <Search
              size={16}
              style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--mgmt-text-muted, #94A3B8)' }}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo tên quản lý, email, số điện thoại..."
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

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
              <option value="active">Đang điều hành</option>
              <option value="inactive">Tạm dừng điều hành</option>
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
            <Loading text="Đang tải danh sách quản lý chi nhánh..." />
          </div>
        ) : managers.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--mgmt-text-muted, #64748B)', fontSize: '13px' }}>
            Không tìm thấy quản lý nào phù hợp với bộ lọc.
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
                      checked={selectedIds.length > 0 && selectedIds.length === managers.length}
                      onChange={toggleSelectAll}
                      style={{ cursor: 'pointer', borderRadius: '4px' }}
                    />
                  </th>
                  <th style={{ padding: '14px 12px', textAlign: 'center', width: '50px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>STT</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Quản Lý Cửa Hàng</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Số Điện Thoại</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Chi Nhánh / Địa Bàn</th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Trạng Thái</th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Ngày Bổ Nhiệm</th>
                  <th style={{ padding: '14px 18px', textAlign: 'center', minWidth: '170px' }}>Thao Tác</th>
                </tr>
              </thead>

              <tbody>
                {managers.map((m, index) => {
                  const isChecked = selectedIds.includes(m._id);
                  const stt = (currentPage - 1) * pageSize + index + 1;
                  const isLocked = m.status === 'inactive' || m.status === 'banned';

                  return (
                    <tr
                      key={m._id}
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
                          onChange={() => toggleSelectOne(m._id)}
                          style={{ cursor: 'pointer', borderRadius: '4px' }}
                        />
                      </td>

                      {/* STT */}
                      <td style={{ padding: '12px', textAlign: 'center', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 600, borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        {stt}
                      </td>

                      {/* Quản lý */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <img
                            src={m.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                            alt={m.name}
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '12px',
                              objectFit: 'cover',
                              border: '1.5px solid #F59E0B',
                              flexShrink: 0
                            }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', fontSize: '13px' }}>
                              {m.name}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', marginTop: '1px' }}>
                              {m.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Số điện thoại */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)', color: 'var(--mgmt-text-main, #334155)', fontWeight: 600 }}>
                        {m.phone || <span style={{ color: 'var(--mgmt-text-muted, #94A3B8)', fontStyle: 'italic' }}>Chưa cập nhật</span>}
                      </td>

                      {/* Chi nhánh / Địa bàn */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)', color: 'var(--mgmt-text-muted, #64748B)', maxWidth: '240px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {m.address || 'Chi nhánh Trung tâm'}
                      </td>

                      {/* Trạng thái */}
                      <td style={{ padding: '12px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        {renderStatusBadge(m.status || 'active')}
                      </td>

                      {/* Ngày bổ nhiệm */}
                      <td style={{ padding: '12px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)', color: 'var(--mgmt-text-muted, #64748B)', fontSize: '11.5px' }}>
                        {formatDate(m.createdAt, false)}
                      </td>

                      {/* Cột Thao tác */}
                      <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <ActionButton
                            icon={Eye}
                            title="Xem chi tiết quản lý"
                            variant="view"
                            size="sm"
                            inline
                            onClick={() => handleViewDetail(m)}
                          />

                          <ActionButton
                            icon={Edit}
                            title="Chỉnh sửa thông tin"
                            variant="edit"
                            size="sm"
                            inline
                            onClick={() => handleOpenEdit(m)}
                          />

                          <ActionButton
                            icon={isLocked ? Lock : Unlock}
                            title={isLocked ? 'Khôi phục quyền quản lý' : 'Tạm dừng quyền quản lý'}
                            variant="lock"
                            size="sm"
                            inline
                            onClick={() => handleToggleStatus(m)}
                          />

                          <ActionButton
                            icon={Trash2}
                            title="Xóa quản lý này"
                            variant="delete"
                            size="sm"
                            inline
                            onClick={() => setDeleteId(m._id)}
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
            <span>Tổng số: <strong style={{ color: 'var(--mgmt-text-main, #0F172A)' }}>{totalCount}</strong> quản lý chi nhánh.</span>
          </div>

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

      {/* Modal Thêm / Chỉnh Sửa Quản Lý */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingManager ? 'Cập Nhật Hồ Sơ Quản Lý' : 'Bổ Nhiệm Quản Lý Mới'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Họ và tên quản lý"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Trần Văn C..."
            required
          />
          <Input
            label="Email tài khoản"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="quanly@solix.vn"
            required
          />
          <Input
            label={editingManager ? 'Mật khẩu mới (bỏ trống nếu giữ nguyên)' : 'Mật khẩu khởi tạo'}
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Tối thiểu 6 ký tự..."
            required={!editingManager}
          />
          <Input
            label="Số điện thoại"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="0901234567..."
          />
          <Input
            label="Chi nhánh / Địa bàn phụ trách"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Chi nhánh Quận 1, TP.HCM / Hà Nội..."
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '16px', borderTop: '1px solid var(--mgmt-border, #E2E8F0)' }}>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Hủy</Button>
            <Button type="submit">
              {editingManager ? 'Lưu thay đổi' : 'Bổ nhiệm quản lý'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Xem Chi Tiết Quản Lý */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="Chi Tiết Hồ Sơ Quản Lý Cửa Hàng"
      >
        {selectedManager && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', paddingBottom: '16px', borderBottom: '1px solid var(--mgmt-border, #E2E8F0)' }}>
              <img
                src={selectedManager.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                alt={selectedManager.name}
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '16px',
                  objectFit: 'cover',
                  border: '2px solid #F59E0B'
                }}
              />
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)' }}>
                  {selectedManager.name}
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 800, padding: '2px 8px', borderRadius: '6px', background: '#FEF3C7', color: '#B45309', border: '1px solid #FCD34D' }}>
                    Quản lý chi nhánh
                  </span>
                  {renderStatusBadge(selectedManager.status || 'active')}
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 700 }}>
                  <Mail size={13} />
                  <span>Email liên hệ</span>
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px', wordBreak: 'break-all' }}>
                  {selectedManager.email}
                </div>
              </div>

              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 700 }}>
                  <Phone size={13} />
                  <span>Số điện thoại</span>
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px' }}>
                  {selectedManager.phone || 'Chưa cập nhật'}
                </div>
              </div>

              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)', gridColumn: 'span 2' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 700 }}>
                  <MapPin size={13} />
                  <span>Chi nhánh / Địa bàn phụ trách</span>
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px' }}>
                  {selectedManager.address || 'Chi nhánh trung tâm'}
                </div>
              </div>

              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 700 }}>
                  <Calendar size={13} />
                  <span>Ngày bổ nhiệm</span>
                </div>
                <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px' }}>
                  {formatDate(selectedManager.createdAt, true)}
                </div>
              </div>

              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 700 }}>
                  <Clock size={13} />
                  <span>Đăng nhập gần nhất</span>
                </div>
                <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px' }}>
                  {selectedManager.lastLogin ? formatDate(selectedManager.lastLogin, true) : 'Chưa ghi nhận'}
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
        message="Bạn có chắc chắn muốn xóa quản lý này khỏi hệ thống không? Quyền điều hành chi nhánh liên quan sẽ bị thu hồi."
      />
    </div>
  );
};

export default ManagerManagement;
