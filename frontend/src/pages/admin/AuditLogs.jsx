import React, { useState, useEffect, useMemo } from 'react';
import { 
  Activity, Search, RotateCw, Download, Filter, 
  Eye, CheckCircle2, AlertCircle, Shield, User, Clock, Globe,
  ArrowUpDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  Database, RefreshCw
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Loading from '../../components/common/Loading';
import { userApi } from '../../api/user.api';
import { formatDate } from '../../utils/formatDate';

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [actionFilter, setActionFilter] = useState('all');

  // Selection & Detail Modal
  const [selectedIds, setSelectedIds] = useState([]);
  const [activeLog, setActiveLog] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await userApi.getAuditLogs({
        page,
        limit,
        search: searchTerm,
        module: moduleFilter,
        action: actionFilter
      });

      if (res.data) {
        if (Array.isArray(res.data)) {
          setLogs(res.data);
          setTotal(res.data.length);
          setTotalPages(Math.ceil(res.data.length / limit) || 1);
        } else if (res.data.items) {
          setLogs(res.data.items);
          setTotal(res.data.total || 0);
          setTotalPages(res.data.totalPages || 1);
        }
      }
    } catch (err) {
      console.error('Lỗi tải nhật ký:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, limit, moduleFilter, actionFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setModuleFilter('all');
    setActionFilter('all');
    setPage(1);
  };

  const handleExport = () => {
    // Export simple CSV
    const headers = ['STT', 'Thời gian', 'Hành động', 'Người thực hiện', 'Vai trò', 'Phân hệ', 'Chi tiết', 'IP'];
    const rows = logs.map((log, idx) => [
      idx + 1,
      formatDate(log.createdAt),
      log.action,
      `"${log.userName || ''}"`,
      log.userRole || '',
      log.module || '',
      `"${(log.details || '').replace(/"/g, '""')}"`,
      log.ipAddress || ''
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Audit_Logs_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Action Badge styles
  const getActionBadge = (action) => {
    const act = (action || '').toUpperCase();
    if (act.includes('LOGIN')) {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '3px 8px',
          borderRadius: '6px',
          fontSize: '11px',
          fontWeight: 700,
          background: '#EFF6FF',
          color: '#2563EB',
          border: '1px solid #BFDBFE'
        }}>
          ● LOGIN
        </span>
      );
    }
    if (act.includes('CREATE')) {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '3px 8px',
          borderRadius: '6px',
          fontSize: '11px',
          fontWeight: 700,
          background: '#ECFDF5',
          color: '#059669',
          border: '1px solid #A7F3D0'
        }}>
          + TẠO MỚI
        </span>
      );
    }
    if (act.includes('UPDATE')) {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '3px 8px',
          borderRadius: '6px',
          fontSize: '11px',
          fontWeight: 700,
          background: '#FFFBEB',
          color: '#D97706',
          border: '1px solid #FDE68A'
        }}>
          ✎ CẬP NHẬT
        </span>
      );
    }
    if (act.includes('DELETE')) {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '3px 8px',
          borderRadius: '6px',
          fontSize: '11px',
          fontWeight: 700,
          background: '#FEF2F2',
          color: '#DC2626',
          border: '1px solid #FECACA'
        }}>
          ✖ XÓA
        </span>
      );
    }
    if (act.includes('STATUS')) {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '3px 8px',
          borderRadius: '6px',
          fontSize: '11px',
          fontWeight: 700,
          background: '#EEF2FF',
          color: '#4F46E5',
          border: '1px solid #C7D2FE'
        }}>
          ↻ ĐỔI TRẠNG THÁI
        </span>
      );
    }
    return (
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '3px 8px',
        borderRadius: '6px',
        fontSize: '11px',
        fontWeight: 700,
        background: '#F1F5F9',
        color: '#475569',
        border: '1px solid #CBD5E1'
      }}>
        {act}
      </span>
    );
  };

  // Module Pill styles
  const getModulePill = (moduleName) => {
    const mod = (moduleName || '').toLowerCase();
    const map = {
      auth: { label: 'Xác thực', color: '#1D4ED8', bg: '#EFF6FF' },
      users: { label: 'Người dùng', color: '#7C3AED', bg: '#F5F3FF' },
      products: { label: 'Sản phẩm', color: '#047857', bg: '#ECFDF5' },
      categories: { label: 'Danh mục', color: '#B45309', bg: '#FFFBEB' },
      orders: { label: 'Đơn hàng', color: '#C026D3', bg: '#FDF4FF' },
      inventory: { label: 'Kho hàng', color: '#0E7490', bg: '#ECFEFF' },
      settings: { label: 'Cấu hình', color: '#334155', bg: '#F8FAFC' },
      reports: { label: 'Báo cáo', color: '#0369A1', bg: '#F0F9FF' },
      system: { label: 'Hệ thống', color: '#4B5563', bg: '#F3F4F6' }
    };

    const target = map[mod] || { label: mod.toUpperCase(), color: '#475569', bg: '#F1F5F9' };

    return (
      <span style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: '12px',
        fontSize: '11px',
        fontWeight: 600,
        color: target.color,
        background: target.bg,
        border: `1px solid ${target.color}30`
      }}>
        {target.label}
      </span>
    );
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(logs.map(l => l._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const borderDivider = '1px solid var(--mgmt-border, #E2E8F0)';

  return (
    <div style={{ background: 'var(--mgmt-bg, #FFFFFF)', minHeight: '100%', paddingBottom: '32px' }}>
      {/* 1. Header */}
      <PageHeader
        title="Nhật Ký Audit Log Hệ Thống"
        icon={Activity}
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Button
              variant="outline"
              size="sm"
              icon={RotateCw}
              onClick={fetchLogs}
              loading={loading}
            >
              Làm mới
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Download}
              onClick={handleExport}
            >
              Export Excel
            </Button>
          </div>
        }
      />

      {/* 2. Filter & Search Bar Card */}
      <div style={{
        background: 'var(--mgmt-card-bg, #FFFFFF)',
        border: '1px solid var(--mgmt-border, #E2E8F0)',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '16px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
      }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
          {/* Search Box */}
          <div style={{ flex: '1 1 280px', position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
            <input
              type="text"
              placeholder="Tìm theo tài khoản, chi tiết, IP, hành động..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px 8px 36px',
                fontSize: '13px',
                border: '1px solid var(--mgmt-border, #E2E8F0)',
                borderRadius: '6px',
                outline: 'none',
                background: '#FFFFFF',
                color: 'var(--mgmt-navy, #1E293B)'
              }}
            />
          </div>

          {/* Module Filter */}
          <div style={{ width: '180px' }}>
            <select
              value={moduleFilter}
              onChange={(e) => { setModuleFilter(e.target.value); setPage(1); }}
              style={{
                width: '100%',
                padding: '8px 12px',
                fontSize: '13px',
                border: '1px solid var(--mgmt-border, #E2E8F0)',
                borderRadius: '6px',
                outline: 'none',
                background: '#FFFFFF',
                color: 'var(--mgmt-navy, #1E293B)',
                cursor: 'pointer'
              }}
            >
              <option value="all">Tất cả phân hệ</option>
              <option value="auth">Xác thực / Đăng nhập</option>
              <option value="users">Người dùng & Tài khoản</option>
              <option value="categories">Danh mục & Menu</option>
              <option value="products">Sản phẩm & Quà tặng</option>
              <option value="orders">Đơn hàng & Giao dịch</option>
              <option value="inventory">Kho hàng & Tồn kho</option>
              <option value="settings">Cấu hình hệ thống</option>
              <option value="reports">Báo cáo & Thống kê</option>
              <option value="system">Hệ thống tổng quan</option>
            </select>
          </div>

          {/* Action Filter */}
          <div style={{ width: '160px' }}>
            <select
              value={actionFilter}
              onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
              style={{
                width: '100%',
                padding: '8px 12px',
                fontSize: '13px',
                border: '1px solid var(--mgmt-border, #E2E8F0)',
                borderRadius: '6px',
                outline: 'none',
                background: '#FFFFFF',
                color: 'var(--mgmt-navy, #1E293B)',
                cursor: 'pointer'
              }}
            >
              <option value="all">Tất cả hành động</option>
              <option value="LOGIN">LOGIN</option>
              <option value="CREATE">CREATE (Tạo mới)</option>
              <option value="UPDATE">UPDATE (Cập nhật)</option>
              <option value="DELETE">DELETE (Xóa)</option>
              <option value="STATUS_CHANGE">STATUS_CHANGE</option>
              <option value="EXPORT">EXPORT (Xuất file)</option>
              <option value="BACKUP">BACKUP (Sao lưu)</option>
            </select>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '8px' }}>
            <Button variant="primary" size="sm" type="submit" icon={Search}>
              Tìm kiếm
            </Button>
            {(searchTerm || moduleFilter !== 'all' || actionFilter !== 'all') && (
              <Button variant="outline" size="sm" type="button" onClick={handleResetFilters}>
                Đặt lại
              </Button>
            )}
          </div>
        </form>
      </div>

      {/* 3. Main Table Card */}
      <div style={{
        background: 'var(--mgmt-card-bg, #FFFFFF)',
        border: '1px solid var(--mgmt-border, #E2E8F0)',
        borderRadius: '8px',
        overflow: 'hidden',
        boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
      }}>
        {loading ? (
          <div style={{ padding: '60px 0' }}>
            <Loading text="Đang tải nhật ký hoạt động hệ thống..." />
          </div>
        ) : logs.length === 0 ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: '#64748B' }}>
            <Activity size={40} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
            <p style={{ fontSize: '14px', fontWeight: 600 }}>Không tìm thấy nhật ký hoạt động nào</p>
            <p style={{ fontSize: '12px', color: '#94A3B8', marginTop: '4px' }}>Thử thay đổi bộ lọc tìm kiếm hoặc làm mới dữ liệu</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{
                  background: 'var(--mgmt-table-header, #F8FAFC)',
                  borderBottom: '1px solid var(--mgmt-border, #E2E8F0)',
                  color: '#64748B',
                  fontWeight: 600,
                  fontSize: '12px'
                }}>
                  <th style={{ width: '40px', padding: '12px 8px', textAlign: 'center', borderRight: borderDivider }}>
                    <input
                      type="checkbox"
                      checked={selectedIds.length > 0 && selectedIds.length === logs.length}
                      onChange={handleSelectAll}
                      style={{ cursor: 'pointer' }}
                    />
                  </th>
                  <th style={{ width: '50px', padding: '12px 8px', textAlign: 'center', borderRight: borderDivider }}>
                    STT
                  </th>
                  <th style={{ width: '160px', padding: '12px 14px', borderRight: borderDivider }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={13} />
                      <span>THỜI GIAN</span>
                    </div>
                  </th>
                  <th style={{ width: '130px', padding: '12px 14px', borderRight: borderDivider }}>
                    HÀNH ĐỘNG
                  </th>
                  <th style={{ width: '180px', padding: '12px 14px', borderRight: borderDivider }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <User size={13} />
                      <span>NGƯỜI THỰC HIỆN</span>
                    </div>
                  </th>
                  <th style={{ width: '120px', padding: '12px 14px', borderRight: borderDivider }}>
                    PHÂN HỆ
                  </th>
                  <th style={{ padding: '12px 14px', borderRight: borderDivider }}>
                    CHI TIẾT HOẠT ĐỘNG
                  </th>
                  <th style={{ width: '120px', padding: '12px 14px', borderRight: borderDivider }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Globe size={13} />
                      <span>ĐỊA CHỈ IP</span>
                    </div>
                  </th>
                  <th style={{ width: '80px', padding: '12px 8px', textAlign: 'center' }}>
                    XEM
                  </th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log, index) => {
                  const isSelected = selectedIds.includes(log._id);
                  const stt = (page - 1) * limit + index + 1;

                  return (
                    <tr
                      key={log._id || index}
                      style={{
                        borderBottom: '1px solid var(--mgmt-border, #E2E8F0)',
                        background: isSelected ? 'var(--mgmt-accent-soft, #EEF2FF)' : '#FFFFFF',
                        transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = '#F8FAFC'; }}
                      onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = '#FFFFFF'; }}
                    >
                      {/* Checkbox */}
                      <td style={{ padding: '10px 8px', textAlign: 'center', borderRight: borderDivider }}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectRow(log._id)}
                          style={{ cursor: 'pointer' }}
                        />
                      </td>

                      {/* STT */}
                      <td style={{ padding: '10px 8px', textAlign: 'center', color: '#64748B', fontSize: '12px', borderRight: borderDivider }}>
                        {stt}
                      </td>

                      {/* Thời gian */}
                      <td style={{ padding: '10px 14px', borderRight: borderDivider, whiteSpace: 'nowrap' }}>
                        <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#334155' }}>
                          {formatDate(log.createdAt)}
                        </span>
                      </td>

                      {/* Hành động */}
                      <td style={{ padding: '10px 14px', borderRight: borderDivider }}>
                        {getActionBadge(log.action)}
                      </td>

                      {/* Người thực hiện */}
                      <td style={{ padding: '10px 14px', borderRight: borderDivider }}>
                        <div style={{ fontWeight: 600, color: 'var(--mgmt-navy, #1E293B)', fontSize: '13px' }}>
                          {log.userName || 'System'}
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                          <span style={{
                            display: 'inline-block',
                            padding: '1px 6px',
                            borderRadius: '4px',
                            background: '#F1F5F9',
                            textTransform: 'uppercase',
                            fontWeight: 600,
                            fontSize: '10px'
                          }}>
                            {log.userRole || 'admin'}
                          </span>
                        </div>
                      </td>

                      {/* Phân hệ */}
                      <td style={{ padding: '10px 14px', borderRight: borderDivider }}>
                        {getModulePill(log.module)}
                      </td>

                      {/* Chi tiết hoạt động */}
                      <td style={{ padding: '10px 14px', borderRight: borderDivider, maxWidth: '320px' }}>
                        <div 
                          style={{
                            fontSize: '13px',
                            color: '#334155',
                            lineHeight: '1.4',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                          title={log.details}
                        >
                          {log.details || '—'}
                        </div>
                      </td>

                      {/* Địa chỉ IP */}
                      <td style={{ padding: '10px 14px', borderRight: borderDivider }}>
                        <span style={{
                          fontFamily: 'monospace',
                          fontSize: '11px',
                          color: '#475569',
                          background: '#F1F5F9',
                          padding: '2px 6px',
                          borderRadius: '4px'
                        }}>
                          {log.ipAddress || '127.0.0.1'}
                        </span>
                      </td>

                      {/* Nút Xem chi tiết */}
                      <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => { setActiveLog(log); setIsDetailOpen(true); }}
                          title="Xem chi tiết"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '32px',
                            height: '32px',
                            borderRadius: '6px',
                            border: '1px solid var(--mgmt-border, #E2E8F0)',
                            background: '#FFFFFF',
                            color: 'var(--mgmt-accent, #3B82F6)',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = 'var(--mgmt-accent, #3B82F6)';
                            e.currentTarget.style.background = 'var(--mgmt-accent-soft, #EFF6FF)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = 'var(--mgmt-border, #E2E8F0)';
                            e.currentTarget.style.background = '#FFFFFF';
                          }}
                        >
                          <Eye size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 4. Pagination Footer */}
        <div style={{
          padding: '12px 16px',
          borderTop: '1px solid var(--mgmt-border, #E2E8F0)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          background: '#FFFFFF',
          fontSize: '13px'
        }}>
          {/* Left info & Page size */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <select
              value={limit}
              onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
              style={{
                padding: '4px 8px',
                border: '1px solid var(--mgmt-border, #E2E8F0)',
                borderRadius: '6px',
                fontSize: '12px',
                outline: 'none',
                background: '#FFFFFF',
                color: '#334155'
              }}
            >
              <option value={10}>10 dòng / trang</option>
              <option value={20}>20 dòng / trang</option>
              <option value={50}>50 dòng / trang</option>
            </select>
            <span style={{ color: '#64748B' }}>
              Tổng số: <strong>{total}</strong> nhật ký. Hiển thị trang {page}/{totalPages}
            </span>
          </div>

          {/* Right Page Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button
              onClick={() => setPage(1)}
              disabled={page <= 1}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '30px',
                height: '30px',
                borderRadius: '6px',
                border: '1px solid var(--mgmt-border, #E2E8F0)',
                background: '#FFFFFF',
                cursor: page <= 1 ? 'not-allowed' : 'pointer',
                opacity: page <= 1 ? 0.4 : 1
              }}
            >
              <ChevronsLeft size={14} />
            </button>
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '30px',
                height: '30px',
                borderRadius: '6px',
                border: '1px solid var(--mgmt-border, #E2E8F0)',
                background: '#FFFFFF',
                cursor: page <= 1 ? 'not-allowed' : 'pointer',
                opacity: page <= 1 ? 0.4 : 1
              }}
            >
              <ChevronLeft size={14} />
            </button>

            {/* Page number */}
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
              .map((p, idx, arr) => (
                <React.Fragment key={p}>
                  {idx > 0 && arr[idx - 1] !== p - 1 && (
                    <span style={{ padding: '0 4px', color: '#94A3B8' }}>...</span>
                  )}
                  <button
                    onClick={() => setPage(p)}
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '6px',
                      border: p === page ? 'none' : '1px solid var(--mgmt-border, #E2E8F0)',
                      background: p === page ? 'var(--mgmt-accent, #3B82F6)' : '#FFFFFF',
                      color: p === page ? '#FFFFFF' : '#334155',
                      fontWeight: p === page ? 700 : 500,
                      cursor: 'pointer'
                    }}
                  >
                    {p}
                  </button>
                </React.Fragment>
              ))}

            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '30px',
                height: '30px',
                borderRadius: '6px',
                border: '1px solid var(--mgmt-border, #E2E8F0)',
                background: '#FFFFFF',
                cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                opacity: page >= totalPages ? 0.4 : 1
              }}
            >
              <ChevronRight size={14} />
            </button>
            <button
              onClick={() => setPage(totalPages)}
              disabled={page >= totalPages}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '30px',
                height: '30px',
                borderRadius: '6px',
                border: '1px solid var(--mgmt-border, #E2E8F0)',
                background: '#FFFFFF',
                cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                opacity: page >= totalPages ? 0.4 : 1
              }}
            >
              <ChevronsRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* 5. Detail Modal */}
      <Modal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        title="Chi Tiết Nhật Ký Hoạt Động"
        size="md"
      >
        {activeLog && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
              background: '#F8FAFC',
              padding: '16px',
              borderRadius: '8px',
              border: '1px solid #E2E8F0'
            }}>
              <div>
                <span style={{ fontSize: '11px', color: '#64748B', display: 'block', fontWeight: 600 }}>THỜI GIAN GHI NHẬN</span>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#1E293B', fontFamily: 'monospace' }}>
                  {formatDate(activeLog.createdAt)}
                </span>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: '#64748B', display: 'block', fontWeight: 600 }}>ĐỊA CHỈ IP</span>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#1E293B', fontFamily: 'monospace' }}>
                  {activeLog.ipAddress || '127.0.0.1'}
                </span>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: '#64748B', display: 'block', fontWeight: 600 }}>NGƯỜI THỰC HIỆN</span>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#1E293B' }}>
                  {activeLog.userName || 'System'}
                </span>
                <span style={{ marginLeft: '6px', fontSize: '11px', color: '#64748B', textTransform: 'uppercase' }}>
                  ({activeLog.userRole || 'admin'})
                </span>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: '#64748B', display: 'block', fontWeight: 600 }}>PHÂN HỆ HỆ THỐNG</span>
                <div style={{ marginTop: '2px' }}>{getModulePill(activeLog.module)}</div>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <span style={{ fontSize: '11px', color: '#64748B', display: 'block', fontWeight: 600 }}>LOẠI HÀNH ĐỘNG</span>
                <div style={{ marginTop: '4px' }}>{getActionBadge(activeLog.action)}</div>
              </div>
            </div>

            <div>
              <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
                NỘI DUNG CHI TIẾT
              </span>
              <div style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: '6px',
                padding: '12px',
                fontSize: '13px',
                lineHeight: '1.6',
                color: '#1E293B',
                maxHeight: '240px',
                overflowY: 'auto',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word'
              }}>
                {activeLog.details || 'Không có chi tiết bổ sung'}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '8px' }}>
              <Button variant="primary" onClick={() => setIsDetailOpen(false)}>
                Đóng
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AuditLogs;
