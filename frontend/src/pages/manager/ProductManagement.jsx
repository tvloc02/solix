import React, { useState, useEffect } from 'react';
import { productApi } from '../../api/product.api';
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader';
import ActionButton from '../../components/common/ActionButton';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Loading from '../../components/common/Loading';
import { formatCurrency } from '../../utils/formatCurrency';
import {
  Package, Plus, Edit, Trash2, Eye, Lock, Unlock,
  Search, FileText, Download, Upload, Lightbulb,
  Check, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  Star, LayoutGrid, List, Tag, Clock, Layers, Sparkles
} from 'lucide-react';

const ProductManagement = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedProd, setSelectedProd] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [editingProd, setEditingProd] = useState(null);

  // Filters & Search & Selection
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState('list'); // list | grid
  const [selectedIds, setSelectedIds] = useState([]);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);

  // Form state
  const [form, setForm] = useState({
    name: '',
    category: '',
    price: '',
    originalPrice: '',
    stock: 100,
    preparationTime: '15 phút',
    images: [''],
    description: '',
    isFeatured: false,
    isAvailable: true
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        productApi.getAll({
          page: currentPage,
          limit: pageSize,
          search: searchTerm || undefined,
          category: categoryFilter !== 'all' ? categoryFilter : undefined
        }),
        productApi.getCategories()
      ]);
      const items = prodRes.data?.items || [];
      setProducts(items);
      setTotalCount(prodRes.data?.total || items.length);
      setCategories(catRes.data || []);
    } catch (err) {
      console.error('Lỗi khi tải sản phẩm:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentPage, pageSize, categoryFilter, statusFilter]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
      loadData();
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const handleOpenCreate = () => {
    setEditingProd(null);
    setForm({
      name: '',
      category: categories[0]?._id || '',
      price: '',
      originalPrice: '',
      stock: 100,
      preparationTime: '15 phút',
      images: ['https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=600&q=80'],
      description: '',
      isFeatured: false,
      isAvailable: true
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (p) => {
    setEditingProd(p);
    setForm({
      name: p.name || '',
      category: p.category?._id || p.category || '',
      price: p.price || '',
      originalPrice: p.originalPrice || '',
      stock: p.stock ?? 100,
      preparationTime: p.preparationTime || '15 phút',
      images: p.images && p.images.length > 0 ? p.images : [''],
      description: p.description || '',
      isFeatured: Boolean(p.isFeatured),
      isAvailable: p.isAvailable !== false
    });
    setModalOpen(true);
  };

  const handleViewDetail = (p) => {
    setSelectedProd(p);
    setDetailModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        originalPrice: form.originalPrice ? Number(form.originalPrice) : undefined,
        stock: Number(form.stock)
      };

      if (editingProd) {
        await productApi.update(editingProd._id, payload);
      } else {
        await productApi.create(payload);
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      alert(err.message || 'Lưu quà tặng thất bại');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await productApi.delete(deleteId);
      setDeleteId(null);
      loadData();
    } catch (err) {
      alert(err.message || 'Xóa sản phẩm thất bại');
    }
  };

  const handleToggleAvailable = async (p) => {
    try {
      await productApi.update(p._id, { isAvailable: !p.isAvailable });
      loadData();
    } catch (err) {
      alert('Không thể đổi trạng thái sản phẩm: ' + err.message);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === products.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map((p) => p._id));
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

  // Filtered by local status if needed
  const displayProducts = products.filter((p) => {
    if (statusFilter === 'available') return p.isAvailable !== false;
    if (statusFilter === 'outOfStock') return p.isAvailable === false || p.stock === 0;
    return true;
  });

  return (
    <div>
      {/* 1. Header chuẩn phong cách DEM */}
      <PageHeader
        title="Quản Lý Quà Tặng & Sản Phẩm"
        icon={Package}
        actions={
          <>
            <PageHeaderButton
              variant="secondary"
              icon={FileText}
              label="File mẫu"
              onClick={() => alert('Đang tạo và tải file mẫu sản phẩm quà tặng Excel...')}
            />
            <PageHeaderButton
              variant="secondary"
              icon={Download}
              label="Export"
              onClick={() => alert('Đã xuất danh sách sản phẩm ra file Excel!')}
            />
            <PageHeaderButton
              variant="secondary"
              icon={Upload}
              label="Import Excel"
              onClick={() => alert('Chọn file Excel để tải lên danh sách quà tặng')}
            />
            <PageHeaderButton
              variant="primary"
              icon={Plus}
              label="Thêm sản phẩm"
              onClick={handleOpenCreate}
            />
            <button
              type="button"
              onClick={() => alert('Trợ lý: Quản lý hộp quà Tết, rượu vang, yến sào và đồng bộ tồn kho.')}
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
              placeholder="Tìm theo tên quà tặng, mô tả, từ khóa..."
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
            {/* Lọc danh mục */}
            <select
              value={categoryFilter}
              onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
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
              <option value="all">Tất cả danh mục quà</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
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
              <option value="available">Đang mở bán</option>
              <option value="outOfStock">Tạm hết hàng</option>
            </select>

            {/* Toggle List / Grid */}
            <div style={{ display: 'inline-flex', borderRadius: '11px', border: '1px solid var(--mgmt-border, #CBD5E1)', overflow: 'hidden' }}>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                title="Xem dạng danh sách"
                style={{
                  padding: '7px 10px',
                  background: viewMode === 'list' ? 'var(--mgmt-accent-subtle, #EFF6FF)' : 'var(--mgmt-card-bg, #FFFFFF)',
                  color: viewMode === 'list' ? 'var(--mgmt-accent, #2563EB)' : 'var(--mgmt-text-muted, #64748B)',
                  border: 'none',
                  borderRight: '1px solid var(--mgmt-border, #CBD5E1)',
                  cursor: 'pointer'
                }}
              >
                <List size={16} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title="Xem dạng lưới thẻ"
                style={{
                  padding: '7px 10px',
                  background: viewMode === 'grid' ? 'var(--mgmt-accent-subtle, #EFF6FF)' : 'var(--mgmt-card-bg, #FFFFFF)',
                  color: viewMode === 'grid' ? 'var(--mgmt-accent, #2563EB)' : 'var(--mgmt-text-muted, #64748B)',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <LayoutGrid size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. BẢNG DỮ LIỆU / LƯỚI THẺ CHUẨN DEM CÓ CỘT DỌC VÀ DÃY ACTION BUTTON ĐỒNG MÀU */}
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
            <Loading text="Đang tải danh sách sản phẩm quà tặng..." />
          </div>
        ) : displayProducts.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--mgmt-text-muted, #64748B)', fontSize: '13px' }}>
            Không tìm thấy quà tặng nào phù hợp với bộ lọc.
          </div>
        ) : viewMode === 'list' ? (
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
                      checked={selectedIds.length > 0 && selectedIds.length === displayProducts.length}
                      onChange={toggleSelectAll}
                      style={{ cursor: 'pointer', borderRadius: '4px' }}
                    />
                  </th>
                  <th style={{ padding: '14px 12px', textAlign: 'center', width: '50px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>STT</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Quà Tặng / Sản Phẩm</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Danh Mục</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Giá Bán</th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Tồn Kho</th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Đánh Giá</th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Trạng Thái</th>
                  <th style={{ padding: '14px 18px', textAlign: 'center', minWidth: '170px' }}>Thao Tác</th>
                </tr>
              </thead>

              <tbody>
                {displayProducts.map((p, index) => {
                  const isChecked = selectedIds.includes(p._id);
                  const stt = (currentPage - 1) * pageSize + index + 1;
                  const thumb = p.images && p.images[0] ? p.images[0] : 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=300&q=80';
                  const isAvailable = p.isAvailable !== false;

                  return (
                    <tr
                      key={p._id}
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
                          onChange={() => toggleSelectOne(p._id)}
                          style={{ cursor: 'pointer', borderRadius: '4px' }}
                        />
                      </td>

                      {/* STT */}
                      <td style={{ padding: '12px', textAlign: 'center', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 600, borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        {stt}
                      </td>

                      {/* Tên sản phẩm + ảnh thumbnail */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <img
                            src={thumb}
                            alt={p.name}
                            style={{
                              width: '44px',
                              height: '44px',
                              borderRadius: '12px',
                              objectFit: 'cover',
                              border: '1.5px solid var(--mgmt-border, #CBD5E1)',
                              flexShrink: 0
                            }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span>{p.name}</span>
                              {p.isFeatured && (
                                <span style={{ padding: '1px 6px', borderRadius: '4px', background: '#FEF3C7', color: '#B45309', fontSize: '10px', fontWeight: 800 }}>
                                  VIP
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', marginTop: '2px', fontFamily: 'monospace' }}>
                              /{p.slug || p._id.slice(-6)}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Danh mục */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        <span style={{
                          display: 'inline-block',
                          padding: '3px 10px',
                          borderRadius: '8px',
                          fontSize: '11px',
                          fontWeight: 700,
                          background: 'var(--mgmt-accent-subtle, #EFF6FF)',
                          color: 'var(--mgmt-accent, #2563EB)',
                          border: '1px solid var(--mgmt-border, #BFDBFE)'
                        }}>
                          {p.category?.name || 'Chưa phân nhóm'}
                        </span>
                      </td>

                      {/* Giá bán */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        <div style={{ fontWeight: 800, color: 'var(--mgmt-accent, #2563EB)', fontSize: '13.5px' }}>
                          {formatCurrency(p.price)}
                        </div>
                        {p.originalPrice && p.originalPrice > p.price && (
                          <div style={{ fontSize: '11px', color: 'var(--mgmt-text-muted, #94A3B8)', textDecoration: 'line-through' }}>
                            {formatCurrency(p.originalPrice)}
                          </div>
                        )}
                      </td>

                      {/* Tồn kho */}
                      <td style={{ padding: '12px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)', fontWeight: 700, color: 'var(--mgmt-text-main, #334155)', fontFamily: 'monospace' }}>
                        {p.stock} phần
                      </td>

                      {/* Đánh giá */}
                      <td style={{ padding: '12px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#D97706', fontWeight: 800, fontSize: '12px' }}>
                          <Star size={13} fill="#F59E0B" color="#F59E0B" />
                          <span>{p.rating || 5.0}</span>
                        </span>
                      </td>

                      {/* Trạng thái */}
                      <td style={{ padding: '12px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        {isAvailable ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '3px 10px',
                            borderRadius: '9999px',
                            fontSize: '10.5px',
                            fontWeight: 700,
                            background: '#DCFCE7',
                            color: '#15803D',
                            border: '1px solid #86EFAC'
                          }}>
                            <Check size={11} strokeWidth={2.5} />
                            <span>Đang mở bán</span>
                          </span>
                        ) : (
                          <span style={{
                            display: 'inline-block',
                            padding: '3px 10px',
                            borderRadius: '9999px',
                            fontSize: '10.5px',
                            fontWeight: 600,
                            background: '#F1F5F9',
                            color: '#64748B',
                            border: '1px solid #CBD5E1'
                          }}>
                            Tạm hết hàng
                          </span>
                        )}
                      </td>

                      {/* Cột Thao tác */}
                      <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <ActionButton
                            icon={Eye}
                            title="Xem chi tiết sản phẩm"
                            variant="view"
                            size="sm"
                            inline
                            onClick={() => handleViewDetail(p)}
                          />

                          <ActionButton
                            icon={Edit}
                            title="Chỉnh sửa sản phẩm"
                            variant="edit"
                            size="sm"
                            inline
                            onClick={() => handleOpenEdit(p)}
                          />

                          <ActionButton
                            icon={isAvailable ? Unlock : Lock}
                            title={isAvailable ? 'Ngưng bán món này' : 'Mở bán trở lại'}
                            variant="lock"
                            size="sm"
                            inline
                            onClick={() => handleToggleAvailable(p)}
                          />

                          <ActionButton
                            icon={Trash2}
                            title="Xóa quà tặng này"
                            variant="delete"
                            size="sm"
                            inline
                            onClick={() => setDeleteId(p._id)}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Grid View Mode */
          <div style={{ padding: '20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '18px' }}>
            {displayProducts.map((p) => {
              const thumb = p.images && p.images[0] ? p.images[0] : 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=400&q=80';
              const isAvailable = p.isAvailable !== false;

              return (
                <div
                  key={p._id}
                  style={{
                    borderRadius: '16px',
                    border: '1px solid var(--mgmt-border, #E2E8F0)',
                    background: 'var(--mgmt-card-bg, #FFFFFF)',
                    overflow: 'hidden',
                    boxShadow: 'var(--mgmt-shadow-sm)',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'transform 0.15s ease, box-shadow 0.15s ease'
                  }}
                >
                  <div style={{ position: 'relative', width: '100%', height: '150px', background: 'var(--mgmt-bg, #F8FAFC)' }}>
                    <img
                      src={thumb}
                      alt={p.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <div style={{ position: 'absolute', top: '10px', left: '10px' }}>
                      <span style={{
                        padding: '3px 8px',
                        borderRadius: '6px',
                        background: 'rgba(255, 255, 255, 0.92)',
                        backdropFilter: 'blur(4px)',
                        fontSize: '10.5px',
                        fontWeight: 800,
                        color: 'var(--mgmt-accent, #2563EB)',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
                      }}>
                        {p.category?.name || 'Hộp quà'}
                      </span>
                    </div>
                  </div>

                  <div style={{ padding: '14px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <h4 style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)', margin: 0, lineHeight: 1.3 }}>
                        {p.name}
                      </h4>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '8px' }}>
                        <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--mgmt-accent, #2563EB)' }}>
                          {formatCurrency(p.price)}
                        </span>
                        <span style={{ fontSize: '11.5px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 600 }}>
                          Kho: {p.stock}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '12px', marginTop: '12px', borderTop: '1px solid var(--mgmt-border, #F1F5F9)' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: isAvailable ? '#15803D' : '#64748B' }}>
                        {isAvailable ? '● Đang bán' : '○ Tạm ngưng'}
                      </span>
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        <ActionButton icon={Eye} variant="view" size="sm" onClick={() => handleViewDetail(p)} />
                        <ActionButton icon={Edit} variant="edit" size="sm" onClick={() => handleOpenEdit(p)} />
                        <ActionButton icon={Trash2} variant="delete" size="sm" onClick={() => setDeleteId(p._id)} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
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
            <span>Tổng số: <strong style={{ color: 'var(--mgmt-text-main, #0F172A)' }}>{totalCount}</strong> sản phẩm quà tặng.</span>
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

      {/* Modal Thêm / Chỉnh Sửa Sản Phẩm */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProd ? 'Cập Nhật Quà Tặng / Sản Phẩm' : 'Thêm Quà Tặng / Hộp Quà Mới'}
        maxWidth="680px"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Tên quà tặng / Hộp quà"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Hộp Quà Tết Như Ý 2026..."
            required
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--mgmt-text-muted, #475569)', display: 'block', marginBottom: '6px' }}>
                Danh mục quà tặng
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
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
                required
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>

            <Input
              label="Số lượng tồn kho"
              type="number"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              placeholder="100"
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <Input
              label="Giá bán (VNĐ)"
              type="number"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              placeholder="950000"
              required
            />
            <Input
              label="Giá gốc niêm yết (VNĐ)"
              type="number"
              value={form.originalPrice}
              onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
              placeholder="1200000"
            />
          </div>

          <Input
            label="URL Hình ảnh đại diện sản phẩm"
            value={form.images[0] || ''}
            onChange={(e) => setForm({ ...form, images: [e.target.value] })}
            placeholder="https://images.unsplash.com/..."
          />

          <Input
            label="Mô tả tóm tắt quy cách đóng gói / thành phần"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Bao gồm: 1 chai vang Bordeaux, 1 hũ hạt macca, 1 hũ yến sào..."
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '12px 0', borderTop: '1px solid var(--mgmt-border, #E2E8F0)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: 600, color: 'var(--mgmt-text-main, #334155)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                style={{ width: '16px', height: '16px', borderRadius: '4px' }}
              />
              Sản phẩm nổi bật / Best-seller Tết
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: 600, color: 'var(--mgmt-text-main, #334155)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.isAvailable}
                onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                style={{ width: '16px', height: '16px', borderRadius: '4px' }}
              />
              Đang mở bán trên trang bán hàng
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '16px', borderTop: '1px solid var(--mgmt-border, #E2E8F0)' }}>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Hủy</Button>
            <Button type="submit">
              {editingProd ? 'Cập nhật quà tặng' : 'Lưu quà tặng'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Xem Chi Tiết Quà Tặng */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="Chi Tiết Quà Tặng & Sản Phẩm"
        maxWidth="600px"
      >
        {selectedProd && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ width: '100%', height: '220px', borderRadius: '16px', overflow: 'hidden', border: '1px solid var(--mgmt-border, #E2E8F0)', background: 'var(--mgmt-bg, #F8FAFC)' }}>
              <img
                src={selectedProd.images && selectedProd.images[0] ? selectedProd.images[0] : 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=600&q=80'}
                alt={selectedProd.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)', margin: 0 }}>
                  {selectedProd.name}
                </h3>
                <span style={{ fontSize: '16px', fontWeight: 900, color: 'var(--mgmt-accent, #2563EB)' }}>
                  {formatCurrency(selectedProd.price)}
                </span>
              </div>
              <p style={{ fontSize: '12.5px', color: 'var(--mgmt-text-muted, #64748B)', marginTop: '8px', lineHeight: 1.5 }}>
                {selectedProd.description || 'Chưa có thông tin mô tả chi tiết sản phẩm.'}
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--mgmt-text-muted, #64748B)' }}>Danh mục quà:</span>
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px' }}>
                  {selectedProd.category?.name || 'Chưa nhóm'}
                </div>
              </div>

              <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '12px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--mgmt-text-muted, #64748B)' }}>Tồn kho:</span>
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', marginTop: '4px' }}>
                  {selectedProd.stock} phần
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
        message="Bạn có chắc chắn muốn xóa sản phẩm quà tặng này khỏi hệ thống không? Dữ liệu đơn hàng lịch sử vẫn được bảo toàn."
      />
    </div>
  );
};

export default ProductManagement;
