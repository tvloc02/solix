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
  UserCog, Plus, Edit, Trash2, Eye, Lock, Unlock,
  Search, FileText, Download, Upload, Lightbulb,
  Check, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  Phone, Mail, MapPin, Calendar, Clock, Briefcase
} from 'lucide-react';

const StaffManagement = () => {
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [editingStaff, setEditingStaff] = useState(null);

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
    role: 'staff',
    status: 'active',
    phone: '',
    address: ''
  });

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const params = {
        role: 'staff',
        page: currentPage,
        limit: pageSize,
        search: searchTerm || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined
      };
      const res = await userApi.getUsers(params);
      const items = res.data?.items || [];
      setStaffList(items);
      setTotalCount(res.data?.total || items.length);
    } catch (err) {
      console.error('Lỗi khi tải danh sách nhân viên:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, [currentPage, pageSize, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
      fetchStaff();
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const handleOpenCreate = () => {
    setEditingStaff(null);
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

  const handleOpenEdit = (s) => {
    setEditingStaff(s);
    setForm({
      name: s.name || '',
      email: s.email || '',
      password: '',
      role: 'staff',
      status: s.status || 'active',
      phone: s.phone || '',
      address: s.address || ''
    });
    setModalOpen(true);
  };

  const handleViewDetail = (s) => {
    setSelectedStaff(s);
    setDetailModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingStaff) {
        const updateData = { ...form };
        if (!updateData.password) delete updateData.password;
        await userApi.update(editingStaff._id, updateData);
      } else {
        await userApi.create(form);
      }
      setModalOpen(false);
      fetchStaff();
    } catch (err) {
      alert(err.message || 'Lưu nhân viên thất bại');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await userApi.delete(deleteId);
      setDeleteId(null);
      fetchStaff();
    } catch (err) {
      alert(err.message || 'Xóa nhân viên thất bại');
    }
  };

  const handleToggleStatus = async (s) => {
    const nextStatus = s.status === 'active' ? 'inactive' : 'active';
    try {
      await userApi.update(s._id, { status: nextStatus });
      fetchStaff();
    } catch (err) {
      alert('Không thể cập nhật trạng thái: ' + err.message);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === staffList.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(staffList.map((s) => s._id));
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
        <span>{isActive ? 'Đang làm việc' : 'Tạm nghỉ'}</span>
      </span>
    );
  };

  return (
    <div>
      {/* 1. Header chuẩn phong cách DEM */}
      <PageHeader
        title="Đội Ngũ Nhân Viên Vận Hành"
        icon={UserCog}
        actions={
          <>
            <PageHeaderButton
              variant="secondary"
              icon={FileText}
              label="File mẫu"
              onClick={() => alert('Đang tạo và tải file mẫu danh sách nhân viên Excel...')}
            />
            <PageHeaderButton
              variant="secondary"
              icon={Download}
              label="Export"
              onClick={() => alert('Đã xuất danh sách nhân sự ra file Excel!')}
            />
            <PageHeaderButton
              variant="secondary"
              icon={Upload}
              label="Import Excel"
              onClick={() => alert('Chọn file Excel để tải lên danh sách nhân viên')}
            />
            <PageHeaderButton
              variant="primary"
              icon={Plus}
              label="Thêm nhân viên"
              onClick={handleOpenCreate}
            />
            <button
              type="button"
              onClick={() => alert('Trợ lý: Quản lý phân công nhân viên chế biến bếp, soạn hàng và giao hàng.')}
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
              placeholder="Tìm theo tên nhân viên, email, số điện thoại..."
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
              <option value="active">Đang làm việc</option>
              <option value="inactive">Tạm nghỉ / Khóa</option>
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
            <Loading text="Đang tải danh sách nhân viên..." />
          </div>
        ) : staffList.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--mgmt-text-muted, #64748B)', fontSize: '13px' }}>
            Không tìm thấy nhân viên nào phù hợp với bộ lọc.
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
                      checked={selectedIds.length > 0 && selectedIds.length === staffList.length}
                      onChange={toggleSelectAll}
                      style={{ cursor: 'pointer', borderRadius: '4px' }}
                    />
                  </th>
                  <th style={{ padding: '14px 12px', textAlign: 'center', width: '50px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>STT</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Nhân Viên</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Số Điện Thoại</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Khu Vực / Chi Nhánh</th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Trạng Thái</th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Ngày Tuyển Dụng</th>
                  <th style={{ padding: '14px 18px', textAlign: 'center', minWidth: '170px' }}>Thao Tác</th>
                </tr>
              </thead>

              <tbody>
                {staffList.map((s, index) => {
                  const isChecked = selectedIds.includes(s._id);
                  const stt = (currentPage - 1) * pageSize + index + 1;
                  const isLocked = s.status === 'inactive' || s.status === 'banned';

                  return (
                    <tr
                      key={s._id}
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
                          onChange={() => toggleSelectOne(s._id)}
                          style={{ cursor: 'pointer', borderRadius: '4px' }}
                        />
                      </td>

                      {/* STT */}
                      <td style={{ padding: '12px', textAlign: 'center', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 600, borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        {stt}
                      </td>

                      {/* Nhân viên */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <img
                            src={s.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                            alt={s.name}
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '12px',
                              objectFit: 'cover',
                              border: '1.5px solid var(--mgmt-accent, #2563EB)',
                              flexShrink: 0
                            }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', fontSize: '13px' }}>
                              {s.name}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', marginTop: '1px' }}>
                              {s.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Số điện thoại */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)', color: 'var(--mgmt-text-main, #334155)', fontWeight: 600 }}>
                        {s.phone || <span style={{ color: 'var(--mgmt-text-muted, #94A3B8)', fontStyle: 'italic' }}>Chưa cập nhật</span>}
                      </td>

                      {/* Khu vực phụ trách */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)', color: 'var(--mgmt-text-muted, #64748B)', maxWidth: '240px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {s.address || 'Chi nhánh trung tâm'}
                      </td>

                      {/* Trạng thái */}
                      <td style={{ padding: '12px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        {renderStatusBadge(s.status || 'active')}
                      </td>

                      {/* Ngày tuyển dụng */}
                      <td style={{ padding: '12px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)', color: 'var(--mgmt-text-muted, #64748B)', fontSize: '11.5px' }}>
                        {formatDate(s.createdAt, false)}
                      </td>

                      {/* Cột Thao tác */}
                      <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <ActionButton
                            icon={Eye}
                            title="Xem chi tiết nhân viên"
                            variant="view"
                            size="sm"
                            inline
                            onClick={() => handleViewDetail(s)}
                          />

                          <ActionButton
                            icon={Edit}
                            title="Chỉnh sửa thông tin"
                            variant="edit"
                            size="sm"
                            inline
                            onClick={() => handleOpenEdit(s)}
                          />

                          <ActionButton
                            icon={isLocked ? Lock : Unlock}
                            title={isLocked ? 'Kích hoạt lại nhân viên' : 'Tạm dừng công việc'}
                            variant="lock"
                            size="sm"
                            inline
                            onClick={() => handleToggleStatus(s)}
                          />

                          <ActionButton
                            icon={Trash2}
                            title="Xóa nhân viên này"
                            variant="delete"
                            size="sm"
                            inline
                            onClick={() => setDeleteId(s._id)}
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
            <span>Tổng số: <strong style={{ color: 'var(--mgmt-text-main, #0F172A)' }}>{totalCount}</strong> nhân sự.</span>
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

      {/* Modal Thêm / Chỉnh Sửa Nhân Viên */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingStaff ? 'Cập Nhật Hồ Sơ Nhân Viên' : 'Đăng Ký Nhân Viên Mới'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Họ và tên nhân viên"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Lê Văn B..."
            required
          />
          <Input
            label="Email tài khoản"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="nhanvien@solix.vn"
            required
          />
          <Input
            label={editingStaff ? 'Mật khẩu mới (bỏ trống nếu giữ nguyên)' : 'Mật khẩu khởi tạo'}
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Tối thiểu 6 ký tự..."
            required={!editingStaff}
          />
          <Input
            label="Số điện thoại"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="0978123456..."
          />
          <Input
            label="Khu vực phụ trách / Địa chỉ"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Chi nhánh Hà Nội / Bếp chế biến..."
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '16px', borderTop: '1px solid var(--mgmt-border, #E2E8F0)' }}>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Hủy</Button>
            <Button type="submit">
              {editingStaff ? 'Lưu thay đổi' : 'Tạo nhân viên'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Xem Chi Tiết Nhân Viên */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="Chi Tiết Hồ Sơ Nhân Viên Vận Hành"
      >
        {selectedStaff && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', paddingBottom: '16px', borderBottom: '1px solid var(--mgmt-border, #E2E8F0)' }}>
              <img
                src={selectedStaff.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                alt={selectedStaff.name}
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
                  {selectedStaff.name}
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 800, padding: '2px 8px', borderRadius: '6px', background: 'var(--mgmt-accent-subtle, #EFF6FF)', color: 'var(--mgmt-accent, #2563EB)' }}>
                    Nhân viên vận hành
                  </span>
                  {renderStatusBadge(selectedStaff.status || 'active')}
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
                  {selectedStaff.email}
                </div>
              </div>

              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 700 }}>
                  <Phone size={13} />
                  <span>Số điện thoại</span>
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px' }}>
                  {selectedStaff.phone || 'Chưa cập nhật'}
                </div>
              </div>

              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)', gridColumn: 'span 2' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 700 }}>
                  <MapPin size={13} />
                  <span>Khu vực phụ trách / Địa chỉ</span>
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px' }}>
                  {selectedStaff.address || 'Chi nhánh trung tâm'}
                </div>
              </div>

              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 700 }}>
                  <Calendar size={13} />
                  <span>Ngày tuyển dụng</span>
                </div>
                <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px' }}>
                  {formatDate(selectedStaff.createdAt, true)}
                </div>
              </div>

              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 700 }}>
                  <Clock size={13} />
                  <span>Đăng nhập gần nhất</span>
                </div>
                <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px' }}>
                  {selectedStaff.lastLogin ? formatDate(selectedStaff.lastLogin, true) : 'Chưa ghi nhận'}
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
        message="Bạn có chắc chắn muốn xóa nhân viên này khỏi hệ thống không? Hành động này không thể hoàn tác."
      />
    </div>
  );
};

export default StaffManagement;
