import React, { useState, useEffect } from 'react';
import { orderApi } from '../../api/order.api';
import { userApi } from '../../api/user.api';
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader';
import ActionButton from '../../components/common/ActionButton';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Loading from '../../components/common/Loading';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import {
  ShoppingCart, Search, FileText, Download, Upload, Lightbulb,
  Check, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  Eye, Edit, Trash2, UserCheck, Clock, MapPin, Phone,
  CreditCard, Package, RefreshCw, AlertCircle
} from 'lucide-react';

const OrderManagement = () => {
  const [orders, setOrders] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search & Selection
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterStaff, setFilterStaff] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);

  // Modals state
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [cancelId, setCancelId] = useState(null);

  // Form selections
  const [chosenStaff, setChosenStaff] = useState('');
  const [chosenStatus, setChosenStatus] = useState('confirmed');

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const [orderRes, staffRes] = await Promise.all([
        orderApi.getOrders({
          page: currentPage,
          limit: pageSize,
          status: filterStatus !== 'all' ? filterStatus : undefined
        }),
        userApi.getUsers({ role: 'staff', limit: 100 })
      ]);
      const items = orderRes.data?.items || [];
      setOrders(items);
      setTotalCount(orderRes.data?.total || items.length);
      setStaffList(staffRes.data?.items || []);
    } catch (err) {
      console.error('Lỗi khi tải đơn hàng:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [currentPage, pageSize, filterStatus]);

  const handleAssign = async () => {
    if (!selectedOrder || !chosenStaff) return;
    try {
      await orderApi.assignStaff(selectedOrder._id, chosenStaff);
      setAssignModalOpen(false);
      fetchOrders();
    } catch (err) {
      alert('Không thể giao nhân viên: ' + err.message);
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedOrder) return;
    try {
      await orderApi.updateStatus(selectedOrder._id, { status: chosenStatus });
      setStatusModalOpen(false);
      fetchOrders();
    } catch (err) {
      alert('Không thể cập nhật trạng thái đơn: ' + err.message);
    }
  };

  const handleCancelOrder = async () => {
    if (!cancelId) return;
    try {
      await orderApi.updateStatus(cancelId, { status: 'cancelled' });
      setCancelId(null);
      fetchOrders();
    } catch (err) {
      alert('Không thể hủy đơn hàng: ' + err.message);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === orders.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(orders.map((o) => o._id));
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

  // Filter local search & staff filter
  const displayOrders = orders.filter((o) => {
    if (filterStaff !== 'all') {
      const staffId = o.assignedStaff?._id || o.assignedStaff;
      if (staffId !== filterStaff) return false;
    }
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const codeMatch = (o.orderCode || '').toLowerCase().includes(term);
      const nameMatch = (o.customerInfo?.fullName || '').toLowerCase().includes(term);
      const phoneMatch = (o.customerInfo?.phone || '').includes(term);
      return codeMatch || nameMatch || phoneMatch;
    }
    return true;
  });

  const renderStatusBadge = (status) => {
    const statusMap = {
      pending: { label: 'Chờ xác nhận', bg: '#FEF3C7', color: '#B45309', border: '#FCD34D' },
      confirmed: { label: 'Đã xác nhận', bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' },
      preparing: { label: 'Đang đóng gói', bg: '#F3E8FF', color: '#7E22CE', border: '#D8B4FE' },
      delivering: { label: 'Đang giao hàng', bg: '#E0F2FE', color: '#0369A1', border: '#7DD3FC' },
      completed: { label: 'Giao thành công', bg: '#DCFCE7', color: '#15803D', border: '#86EFAC' },
      cancelled: { label: 'Đã hủy đơn', bg: '#FFF1F2', color: '#BE123C', border: '#FDA4AF' }
    };

    const s = statusMap[status] || { label: status, bg: '#F1F5F9', color: '#64748B', border: '#CBD5E1' };

    return (
      <span style={{
        display: 'inline-block',
        padding: '3px 10px',
        borderRadius: '9999px',
        fontSize: '11px',
        fontWeight: 700,
        background: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
        whiteSpace: 'nowrap'
      }}>
        {s.label}
      </span>
    );
  };

  return (
    <div>
      {/* 1. Header chuẩn phong cách DEM */}
      <PageHeader
        title="Quản Lý & Phân Bổ Đơn Hàng"
        icon={ShoppingCart}
        actions={
          <>
            <PageHeaderButton
              variant="secondary"
              icon={RefreshCw}
              label="Tải lại đơn"
              onClick={fetchOrders}
            />
            <PageHeaderButton
              variant="secondary"
              icon={Download}
              label="Export Excel"
              onClick={() => alert('Đã xuất danh sách đơn hàng ra file Excel!')}
            />
            <PageHeaderButton
              variant="secondary"
              icon={Upload}
              label="Import Excel"
              onClick={() => alert('Tải lên đơn hàng từ hệ thống đối tác')}
            />
            <button
              type="button"
              onClick={() => alert('Trợ lý: Quản lý điều phối đơn hàng, phân công nhân viên xử lý và cập nhật tiến độ giao hàng.')}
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
              placeholder="Tìm theo mã đơn (#ORD-...), tên khách, số điện thoại..."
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
            {/* Lọc trạng thái đơn */}
            <select
              value={filterStatus}
              onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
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
              <option value="all">Tất cả trạng thái đơn</option>
              <option value="pending">Chờ xác nhận</option>
              <option value="confirmed">Đã xác nhận</option>
              <option value="preparing">Đang đóng gói</option>
              <option value="delivering">Đang giao hàng</option>
              <option value="completed">Giao thành công</option>
              <option value="cancelled">Đã hủy đơn</option>
            </select>

            {/* Lọc nhân viên */}
            <select
              value={filterStaff}
              onChange={(e) => { setFilterStaff(e.target.value); setCurrentPage(1); }}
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
              <option value="all">Tất cả nhân viên phụ trách</option>
              {staffList.map((s) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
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
            <Loading text="Đang tải danh sách đơn hàng..." />
          </div>
        ) : displayOrders.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--mgmt-text-muted, #64748B)', fontSize: '13px' }}>
            Không tìm thấy đơn hàng nào phù hợp với bộ lọc.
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
                      checked={selectedIds.length > 0 && selectedIds.length === displayOrders.length}
                      onChange={toggleSelectAll}
                      style={{ cursor: 'pointer', borderRadius: '4px' }}
                    />
                  </th>
                  <th style={{ padding: '14px 12px', textAlign: 'center', width: '50px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>STT</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Mã Đơn Hàng</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Khách Hàng</th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Số Món</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Tổng Tiền</th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Trạng Thái Đơn</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Nhân Viên Xử Lý</th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Thời Gian Đặt</th>
                  <th style={{ padding: '14px 18px', textAlign: 'center', minWidth: '170px' }}>Thao Tác</th>
                </tr>
              </thead>

              <tbody>
                {displayOrders.map((o, index) => {
                  const isChecked = selectedIds.includes(o._id);
                  const stt = (currentPage - 1) * pageSize + index + 1;
                  const staffName = o.assignedStaff?.name || (typeof o.assignedStaff === 'string' ? o.assignedStaff : null);

                  return (
                    <tr
                      key={o._id}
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
                          onChange={() => toggleSelectOne(o._id)}
                          style={{ cursor: 'pointer', borderRadius: '4px' }}
                        />
                      </td>

                      {/* STT */}
                      <td style={{ padding: '12px', textAlign: 'center', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 600, borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        {stt}
                      </td>

                      {/* Mã đơn */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        <span style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--mgmt-accent, #2563EB)', fontSize: '13px' }}>
                          #{o.orderCode || o._id.slice(-6).toUpperCase()}
                        </span>
                      </td>

                      {/* Khách hàng */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        <div style={{ fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', fontSize: '13px' }}>
                          {o.customerInfo?.fullName || 'Khách vãng lai'}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Phone size={11} />
                          <span>{o.customerInfo?.phone || 'Chưa có SĐT'}</span>
                        </div>
                      </td>

                      {/* Số lượng món */}
                      <td style={{ padding: '12px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)', fontWeight: 700, color: 'var(--mgmt-text-main, #334155)' }}>
                        {o.items?.length || 0} món
                      </td>

                      {/* Tổng tiền */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        <div style={{ fontWeight: 800, color: 'var(--mgmt-accent, #2563EB)', fontSize: '13.5px' }}>
                          {formatCurrency(o.finalAmount || 0)}
                        </div>
                        <div style={{ fontSize: '10.5px', color: 'var(--mgmt-text-muted, #94A3B8)', textTransform: 'uppercase', fontWeight: 600 }}>
                          {o.paymentMethod === 'cod' ? 'Tiền mặt (COD)' : o.paymentMethod || 'Chuyển khoản'}
                        </div>
                      </td>

                      {/* Trạng thái đơn */}
                      <td style={{ padding: '12px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        {renderStatusBadge(o.orderStatus)}
                      </td>

                      {/* Nhân viên phụ trách */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        {staffName ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: 700, color: 'var(--mgmt-navy, #1E3A8A)', fontSize: '12px' }}>
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#16A34A' }}></span>
                            {staffName}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--mgmt-text-muted, #94A3B8)', fontStyle: 'italic', fontSize: '11.5px' }}>
                            Chưa phân công
                          </span>
                        )}
                      </td>

                      {/* Thời gian đặt */}
                      <td style={{ padding: '12px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)', color: 'var(--mgmt-text-muted, #64748B)', fontSize: '11.5px' }}>
                        {formatDate(o.createdAt, true)}
                      </td>

                      {/* Cột Thao tác */}
                      <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <ActionButton
                            icon={Eye}
                            title="Xem chi tiết đơn hàng"
                            variant="view"
                            size="sm"
                            inline
                            onClick={() => { setSelectedOrder(o); setDetailModalOpen(true); }}
                          />

                          <ActionButton
                            icon={UserCheck}
                            title="Phân công nhân viên xử lý"
                            variant="add"
                            size="sm"
                            inline
                            onClick={() => { setSelectedOrder(o); setChosenStaff(o.assignedStaff?._id || o.assignedStaff || ''); setAssignModalOpen(true); }}
                          />

                          <ActionButton
                            icon={Edit}
                            title="Đổi trạng thái đơn"
                            variant="edit"
                            size="sm"
                            inline
                            onClick={() => { setSelectedOrder(o); setChosenStatus(o.orderStatus || 'confirmed'); setStatusModalOpen(true); }}
                          />

                          <ActionButton
                            icon={Trash2}
                            title="Hủy đơn hàng này"
                            variant="delete"
                            size="sm"
                            inline
                            disabled={o.orderStatus === 'cancelled' || o.orderStatus === 'completed'}
                            onClick={() => setCancelId(o._id)}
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
            <span>Tổng số: <strong style={{ color: 'var(--mgmt-text-main, #0F172A)' }}>{totalCount}</strong> đơn hàng.</span>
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

      {/* Modal Phân Công Nhân Viên */}
      <Modal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title="Phân Công Nhân Viên Phụ Trách Đơn"
        maxWidth="500px"
      >
        {selectedOrder && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <p style={{ fontSize: '13px', color: 'var(--mgmt-text-muted, #64748B)', margin: 0 }}>
              Giao đơn hàng <strong style={{ color: 'var(--mgmt-accent, #2563EB)', fontFamily: 'monospace' }}>#{selectedOrder.orderCode}</strong> cho nhân viên chuẩn bị, chế biến hoặc bàn giao cho shipper:
            </p>

            <div>
              <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--mgmt-text-muted, #475569)', display: 'block', marginBottom: '6px' }}>
                Chọn nhân viên phụ trách:
              </label>
              <select
                value={chosenStaff}
                onChange={(e) => setChosenStaff(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: '1px solid var(--mgmt-border, #CBD5E1)',
                  background: 'var(--mgmt-card-bg, #FFFFFF)',
                  color: 'var(--mgmt-text-main, #0F172A)',
                  fontSize: '13px',
                  outline: 'none'
                }}
              >
                <option value="">-- Chọn nhân viên trong danh sách --</option>
                {staffList.map((s) => (
                  <option key={s._id} value={s._id}>{s.name} ({s.email})</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '16px', borderTop: '1px solid var(--mgmt-border, #E2E8F0)' }}>
              <Button variant="outline" onClick={() => setAssignModalOpen(false)}>Hủy</Button>
              <Button onClick={handleAssign}>Xác nhận giao đơn</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Cập Nhật Trạng Thái Đơn */}
      <Modal
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        title="Cập Nhật Tiến Độ & Trạng Thái Đơn Hàng"
        maxWidth="500px"
      >
        {selectedOrder && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <p style={{ fontSize: '13px', color: 'var(--mgmt-text-muted, #64748B)', margin: 0 }}>
              Thay đổi trạng thái quy trình xử lý cho đơn <strong style={{ color: 'var(--mgmt-accent, #2563EB)', fontFamily: 'monospace' }}>#{selectedOrder.orderCode}</strong>:
            </p>

            <div>
              <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--mgmt-text-muted, #475569)', display: 'block', marginBottom: '6px' }}>
                Trạng thái mới:
              </label>
              <select
                value={chosenStatus}
                onChange={(e) => setChosenStatus(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: '1px solid var(--mgmt-border, #CBD5E1)',
                  background: 'var(--mgmt-card-bg, #FFFFFF)',
                  color: 'var(--mgmt-text-main, #0F172A)',
                  fontSize: '13px',
                  outline: 'none'
                }}
              >
                <option value="pending">Chờ xác nhận (Pending)</option>
                <option value="confirmed">Đã xác nhận (Confirmed)</option>
                <option value="preparing">Đang đóng gói / Chế biến (Preparing)</option>
                <option value="delivering">Đang giao hàng (Delivering)</option>
                <option value="completed">Đã giao thành công (Completed)</option>
                <option value="cancelled">Hủy đơn hàng (Cancelled)</option>
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '16px', borderTop: '1px solid var(--mgmt-border, #E2E8F0)' }}>
              <Button variant="outline" onClick={() => setStatusModalOpen(false)}>Hủy</Button>
              <Button onClick={handleUpdateStatus}>Cập nhật trạng thái</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Xem Chi Tiết Đơn Hàng */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="Chi Tiết Đơn Hàng Đầy Đủ"
        maxWidth="680px"
      >
        {selectedOrder && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* Header đơn */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '14px', borderBottom: '1px solid var(--mgmt-border, #E2E8F0)' }}>
              <div>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--mgmt-text-muted, #64748B)' }}>Mã đơn hàng</span>
                <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--mgmt-accent, #2563EB)', margin: '2px 0 0', fontFamily: 'monospace' }}>
                  #{selectedOrder.orderCode}
                </h3>
              </div>
              <div>
                {renderStatusBadge(selectedOrder.orderStatus)}
              </div>
            </div>

            {/* Thông tin giao nhận */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--mgmt-text-muted, #64748B)' }}>Khách nhận hàng:</span>
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px' }}>
                  {selectedOrder.customerInfo?.fullName || 'Khách vãng lai'}
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--mgmt-text-muted, #64748B)', marginTop: '2px' }}>
                  SĐT: {selectedOrder.customerInfo?.phone || 'N/A'}
                </div>
              </div>

              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--mgmt-text-muted, #64748B)' }}>Địa chỉ nhận hàng:</span>
                <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px', lineHeight: 1.4 }}>
                  {selectedOrder.customerInfo?.address || 'Chưa cung cấp địa chỉ'}
                </div>
              </div>
            </div>

            {/* Danh sách các sản phẩm trong đơn */}
            <div>
              <h4 style={{ fontSize: '13px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)', marginBottom: '8px' }}>
                Danh sách món / Hộp quà:
              </h4>
              <div style={{ border: '1px solid var(--mgmt-border, #E2E8F0)', borderRadius: '12px', overflow: 'hidden' }}>
                {selectedOrder.items && selectedOrder.items.length > 0 ? (
                  selectedOrder.items.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 14px',
                        borderBottom: idx < selectedOrder.items.length - 1 ? '1px solid var(--mgmt-border, #F1F5F9)' : 'none',
                        background: 'var(--mgmt-card-bg, #FFFFFF)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'var(--mgmt-bg, #F8FAFC)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Package size={18} color="var(--mgmt-accent, #2563EB)" />
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '12.5px', color: 'var(--mgmt-text-main, #0F172A)' }}>
                            {item.product?.name || item.name || 'Sản phẩm quà tặng'}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)' }}>
                            SL: {item.quantity} x {formatCurrency(item.price)}
                          </div>
                        </div>
                      </div>
                      <div style={{ fontWeight: 800, fontSize: '13px', color: 'var(--mgmt-accent, #2563EB)' }}>
                        {formatCurrency((item.price || 0) * (item.quantity || 1))}
                      </div>
                    </div>
                  ))
                ) : (
                  <div style={{ padding: '16px', textAlign: 'center', color: 'var(--mgmt-text-muted, #64748B)', fontSize: '12px' }}>
                    Không có chi tiết mặt hàng
                  </div>
                )}
              </div>
            </div>

            {/* Tổng kết tiền */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', background: 'var(--mgmt-accent-subtle, #EFF6FF)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #BFDBFE)' }}>
              <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--mgmt-navy, #1E3A8A)' }}>
                Tổng thanh toán thực thu:
              </span>
              <span style={{ fontSize: '18px', fontWeight: 900, color: 'var(--mgmt-accent, #2563EB)' }}>
                {formatCurrency(selectedOrder.finalAmount || 0)}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '10px' }}>
              <Button onClick={() => setDetailModalOpen(false)}>Đóng</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Xác nhận hủy đơn */}
      <ConfirmDialog
        isOpen={Boolean(cancelId)}
        onClose={() => setCancelId(null)}
        onConfirm={handleCancelOrder}
        title="Xác nhận hủy đơn hàng"
        message="Bạn có chắc chắn muốn hủy đơn hàng này không? Trạng thái sẽ được chuyển sang 'Đã hủy' (Cancelled)."
        confirmText="Hủy đơn ngay"
      />
    </div>
  );
};

export default OrderManagement;
