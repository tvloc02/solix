import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { productApi } from '../../api/product.api';
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader';
import ActionButton from '../../components/common/ActionButton';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Loading from '../../components/common/Loading';
import {
  FolderTree, Plus, Edit, Trash2, Eye, Lock, Unlock,
  Search, FileText, Download, Upload, Lightbulb,
  Gift, Package, Wine, Award, Sparkles, Crown, Coffee,
  Utensils, Tag, Gem, Heart, Star, LayoutGrid, List,
  CornerDownRight, Check, ChevronLeft, ChevronRight,
  ChevronsLeft, ChevronsRight, Sliders, SlidersHorizontal,
  LayoutTemplate, Image as ImageIcon, Columns, Layers
} from 'lucide-react';

const iconMap = {
  Gift, Package, Wine, Award, Sparkles, Crown,
  Coffee, Utensils, Tag, Gem, Heart, Star
};

const CategoryManagement = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedCat, setSelectedCat] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [editingCat, setEditingCat] = useState(null);

  // Cấu hình giao diện hiển thị trang danh mục
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [configuringCat, setConfiguringCat] = useState(null);
  const [configForm, setConfigForm] = useState({
    layoutType: 'split',
    splitDirection: 'left-text',
    bannerImage: '',
    bannerTitle: '',
    bannerSubtitle: '',
    bannerBadge: '',
    promoCode1: '',
    promoCode2: '',
    featuredProductName: '',
    featuredProductPrice: 0,
    featuredProductImage: '',
    bannerHeight: '400px',
    bannerOverlay: 'wine-dark'
  });
  const [savingConfig, setSavingConfig] = useState(false);

  // Filters & Search & View mode
  const [searchTerm, setSearchTerm] = useState('');
  const [levelFilter, setLevelFilter] = useState('all'); // all | parent | sub
  const [statusFilter, setStatusFilter] = useState('all'); // all | menu | hidden
  const [viewMode, setViewMode] = useState('list'); // list | grid
  const [selectedIds, setSelectedIds] = useState([]);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Form data
  const [form, setForm] = useState({
    name: '',
    slug: '',
    parentId: '',
    isCategoryType: 'parent',
    icon: 'Gift',
    description: '',
    image: '',
    sortOrder: 1,
    isMenuItem: true,
    isActive: true
  });

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await productApi.getCategories();
      setCategories(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const parentCategories = categories.filter((c) => !c.parentId);

  const handleOpenCreate = (preselectedParentId = '') => {
    setEditingCat(null);
    setForm({
      name: '',
      slug: '',
      parentId: preselectedParentId || '',
      isCategoryType: preselectedParentId ? 'sub' : 'parent',
      icon: 'Gift',
      description: '',
      image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=500&q=80',
      sortOrder: categories.length + 1,
      isMenuItem: !preselectedParentId,
      isActive: true
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (cat) => {
    setEditingCat(cat);
    const isSub = Boolean(cat.parentId);
    setForm({
      name: cat.name,
      slug: cat.slug,
      parentId: cat.parentId?._id || cat.parentId || '',
      isCategoryType: isSub ? 'sub' : 'parent',
      icon: cat.icon || 'Gift',
      description: cat.description || '',
      image: cat.image || '',
      sortOrder: cat.sortOrder || 1,
      isMenuItem: cat.isMenuItem ?? true,
      isActive: cat.isActive ?? true
    });
    setModalOpen(true);
  };

  const handleViewDetail = (cat) => {
    setSelectedCat(cat);
    setDetailModalOpen(true);
  };

  const handleToggleMenu = async (cat) => {
    try {
      const nextMenuStatus = !cat.isMenuItem;
      await productApi.updateCategory(cat._id, { isMenuItem: nextMenuStatus });
      setCategories((prev) =>
        prev.map((c) => (c._id === cat._id ? { ...c, isMenuItem: nextMenuStatus } : c))
      );
    } catch (err) {
      alert(err.message || 'Lỗi cập nhật trạng thái menu');
    }
  };

  const handleOpenConfig = (cat) => {
    setConfiguringCat(cat);
    const existing = cat.layoutConfig || {};
    setConfigForm({
      layoutType: existing.layoutType || 'split',
      splitDirection: existing.splitDirection || 'left-text',
      bannerImage: existing.bannerImage || cat.image || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1600&q=80',
      bannerTitle: existing.bannerTitle || cat.name || '',
      bannerSubtitle: existing.bannerSubtitle || cat.description || 'Đa dạng giỏ quà Tết cao cấp, hộp quà tất niên doanh nghiệp, rượu vang nhập khẩu và yến sào Khánh Hòa.',
      bannerBadge: existing.bannerBadge || 'Bộ Sưu Tập Quà Biếu & Quà Tết 2026',
      promoCode1: existing.promoCode1 || 'Mã: TET2026 (Chiết khấu 10% doanh nghiệp)',
      promoCode2: existing.promoCode2 || 'Mã: FREESHIP (Giao hàng toàn quốc)',
      featuredProductName: existing.featuredProductName || `${cat.name} Thượng Hạng VIP`,
      featuredProductPrice: existing.featuredProductPrice || 1250000,
      featuredProductImage: existing.featuredProductImage || cat.image || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80',
      bannerHeight: existing.bannerHeight || '400px',
      bannerOverlay: existing.bannerOverlay || 'wine-dark'
    });
    setConfigModalOpen(true);
  };

  // Chọn ảnh trực tiếp từ máy tính bằng FileReader
  const handleLocalImageSelect = (e, field) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      alert('Kích thước tệp quá lớn! Vui lòng chọn ảnh dưới 15MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      setConfigForm(prev => ({
        ...prev,
        [field]: event.target.result
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    if (!configuringCat) return;
    setSavingConfig(true);
    try {
      await productApi.updateCategory(configuringCat._id, {
        layoutConfig: configForm
      });
      setConfigModalOpen(false);
      fetchCategories();
      alert(`Đã lưu cấu hình giao diện hiển thị cho "${configuringCat.name}" thành công!`);
    } catch (err) {
      alert(err.message || 'Lỗi lưu cấu hình danh mục');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: form.name,
        slug: form.slug,
        icon: form.icon,
        description: form.description,
        image: form.image,
        sortOrder: Number(form.sortOrder),
        isMenuItem: form.isCategoryType === 'parent' ? form.isMenuItem : false,
        isActive: form.isActive,
        parentId: form.isCategoryType === 'sub' ? form.parentId : null
      };

      if (editingCat) {
        await productApi.updateCategory(editingCat._id, payload);
      } else {
        await productApi.createCategory(payload);
      }
      setModalOpen(false);
      fetchCategories();
    } catch (err) {
      alert(err.message || 'Lỗi lưu danh mục');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await productApi.deleteCategory(deleteId);
      setDeleteId(null);
      fetchCategories();
    } catch (err) {
      alert(err.message || 'Lỗi xóa danh mục');
    }
  };

  // Lọc danh mục theo cấp bậc, trạng thái, từ khóa
  const filteredList = categories.filter((c) => {
    const isSub = Boolean(c.parentId);
    if (levelFilter === 'parent' && isSub) return false;
    if (levelFilter === 'sub' && !isSub) return false;
    if (statusFilter === 'menu' && !c.isMenuItem) return false;
    if (statusFilter === 'hidden' && c.isMenuItem) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const matchName = c.name?.toLowerCase().includes(q);
      const matchSlug = c.slug?.toLowerCase().includes(q);
      const matchParent = c.parentId?.name?.toLowerCase().includes(q);
      return matchName || matchSlug || matchParent;
    }
    return true;
  });

  // Phân trang
  const totalItems = filteredList.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedList = filteredList.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const toggleSelectAll = () => {
    if (selectedIds.length === paginatedList.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedList.map((c) => c._id));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div>
      {/* 1. PageHeader chuẩn phong cách DEM - màu sắc theo active theme */}
      <PageHeader
        title="Quản Lý Danh Mục"
        icon={FolderTree}
        actions={
          <>
            <Link to="/admin/categories/icons" style={{ textDecoration: 'none' }}>
              <PageHeaderButton
                variant="secondary"
                icon={Sliders}
                label="Cấu hình Icon & Button"
                title="Mở trang cấu hình riêng cho icon và action button"
              />
            </Link>

            <PageHeaderButton
              variant="secondary"
              icon={FileText}
              label="File mẫu"
              onClick={() => alert('Đang tạo và tải file mẫu danh mục quà tặng Excel...')}
            />
            <PageHeaderButton
              variant="secondary"
              icon={Download}
              label="Export"
              onClick={() => alert('Đã xuất danh sách danh mục ra file Excel!')}
            />
            <PageHeaderButton
              variant="secondary"
              icon={Upload}
              label="Import Excel"
              onClick={() => alert('Chọn file Excel để tải lên danh mục')}
            />

            <PageHeaderButton
              variant="primary"
              icon={Plus}
              label="Thêm danh mục"
              onClick={() => handleOpenCreate('')}
            />

            <button
              type="button"
              onClick={() => alert('Hệ thống hỗ trợ đồng bộ danh mục chính lên thanh điều hướng trang chủ và quản lý tiểu mục con.')}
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

      {/* 2. Thẻ Tìm Kiếm & Bộ Lọc chuẩn DEM - màu sắc theo active theme */}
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
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              placeholder="Tìm theo tên danh mục, slug, danh mục cha..."
              style={{
                width: '100%',
                padding: '9px 12px 9px 36px',
                borderRadius: '12px',
                border: '1px solid var(--mgmt-border, #CBD5E1)',
                fontSize: '12.5px',
                background: 'var(--mgmt-bg, #F8FAFC)',
                color: 'var(--mgmt-text-main, #0F172A)',
                outline: 'none',
                transition: 'border 0.15s'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = 'var(--mgmt-accent, #2563EB)';
                e.currentTarget.style.background = 'var(--mgmt-card-bg, #FFFFFF)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'var(--mgmt-border, #CBD5E1)';
                e.currentTarget.style.background = 'var(--mgmt-bg, #F8FAFC)';
              }}
            />
          </div>

          {/* Bộ lọc bên phải */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
            {/* Lọc cấp bậc */}
            <select
              value={levelFilter}
              onChange={(e) => { setLevelFilter(e.target.value); setCurrentPage(1); }}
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
              <option value="all">Tất cả cấp bậc</option>
              <option value="parent">Chỉ Danh mục chính (Menu)</option>
              <option value="sub">Chỉ Tiểu mục con</option>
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
              <option value="menu">Đang hiện trên Menu</option>
              <option value="hidden">Ẩn trên Menu</option>
            </select>

            {/* Toggle List / Grid view */}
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

      {/* 3. BẢNG DỮ LIỆU & ACTION BUTTONS - màu sắc theo active theme */}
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
            <Loading text="Đang tải danh mục quà tặng..." />
          </div>
        ) : paginatedList.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--mgmt-text-muted, #64748B)', fontSize: '13px' }}>
            Không tìm thấy danh mục hoặc tiểu mục nào phù hợp với bộ lọc.
          </div>
        ) : viewMode === 'list' ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12.5px' }}>
              {/* Header bảng theo active theme với cột dọc phân chia rõ ràng */}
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
                      checked={selectedIds.length > 0 && selectedIds.length === paginatedList.length}
                      onChange={toggleSelectAll}
                      style={{ cursor: 'pointer', borderRadius: '4px' }}
                    />
                  </th>
                  <th style={{ padding: '14px 12px', textAlign: 'center', width: '50px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>STT</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Danh Mục Quà Tặng</th>
                  <th style={{ padding: '14px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Thuộc Nhóm Cha</th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Cấp Bậc</th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Trạng Thái Menu</th>
                  <th style={{ padding: '14px 14px', textAlign: 'center', width: '60px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>Thứ Tự</th>
                  <th style={{ padding: '14px 18px', textAlign: 'center', minWidth: '225px' }}>Thao Tác</th>
                </tr>
              </thead>

              <tbody>
                {paginatedList.map((cat, index) => {
                  const isSub = Boolean(cat.parentId);
                  const IconComp = iconMap[cat.icon] || Gift;
                  const isChecked = selectedIds.includes(cat._id);
                  const parentName = cat.parentId?.name || (typeof cat.parentId === 'string' ? cat.parentId : '');
                  const stt = (currentPage - 1) * pageSize + index + 1;

                  return (
                    <tr
                      key={cat._id}
                      style={{
                        borderBottom: '1px solid var(--mgmt-border, #F1F5F9)',
                        background: isChecked ? 'var(--mgmt-accent-subtle, #EFF6FF)' : isSub ? 'var(--mgmt-bg, #FAFAFA)' : 'var(--mgmt-card-bg, #FFFFFF)',
                        transition: 'background 0.15s ease'
                      }}
                    >
                      {/* Checkbox */}
                      <td style={{ padding: '12px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOne(cat._id)}
                          style={{ cursor: 'pointer', borderRadius: '4px' }}
                        />
                      </td>

                      {/* STT */}
                      <td style={{ padding: '12px', textAlign: 'center', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 600, borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        {stt}
                      </td>

                      {/* Danh mục (Icon + Tên + Mô tả) */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          {isSub ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', paddingLeft: '14px' }}>
                              <CornerDownRight size={14} color="var(--mgmt-text-muted, #94A3B8)" />
                              <div
                                style={{
                                  width: '34px',
                                  height: '34px',
                                  borderRadius: '10px',
                                  background: 'var(--mgmt-bg, #F8FAFC)',
                                  border: '1px solid var(--mgmt-border, #CBD5E1)',
                                  color: 'var(--mgmt-navy, #1E3A8A)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0
                                }}
                              >
                                <IconComp size={16} strokeWidth={2.3} />
                              </div>
                            </div>
                          ) : (
                            <div
                              style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '11px',
                                background: 'var(--mgmt-accent-subtle, #EFF6FF)',
                                border: '1.5px solid var(--mgmt-accent, #2563EB)',
                                color: 'var(--mgmt-accent, #2563EB)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.08)'
                              }}
                            >
                              <IconComp size={18} strokeWidth={2.4} />
                            </div>
                          )}

                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', fontSize: isSub ? '12.5px' : '13.5px' }}>
                              {cat.name}
                            </div>
                            <div style={{ fontSize: '10.5px', color: 'var(--mgmt-text-muted, #64748B)', fontFamily: 'monospace', marginTop: '1px' }}>
                              /{cat.slug}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Thuộc nhóm cha */}
                      <td style={{ padding: '12px 16px', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        {isSub ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600, color: 'var(--mgmt-text-main, #334155)' }}>
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--mgmt-accent, #2563EB)' }}></span>
                            {parentName || 'Danh mục cha'}
                          </span>
                        ) : (
                          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--mgmt-text-muted, #94A3B8)', textTransform: 'uppercase' }}>
                            Gốc (Root)
                          </span>
                        )}
                      </td>

                      {/* Cấp bậc: Danh mục chính vs Tiểu mục con (Tuân thủ bảng màu active) */}
                      <td style={{ padding: '12px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        {isSub ? (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '3px 10px',
                              borderRadius: '9999px',
                              fontSize: '10.5px',
                              fontWeight: 700,
                              background: 'var(--mgmt-accent-subtle, #F1F5F9)',
                              border: '1px solid var(--mgmt-accent, #2563EB)',
                              color: 'var(--mgmt-accent, #2563EB)'
                            }}
                          >
                            Tiểu mục con
                          </span>
                        ) : (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '3px 10px',
                              borderRadius: '9999px',
                              fontSize: '10.5px',
                              fontWeight: 700,
                              background: 'linear-gradient(135deg, var(--mgmt-accent, #2563EB) 0%, var(--mgmt-navy, #1E3A8A) 100%)',
                              color: '#FFFFFF',
                              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.12)'
                            }}
                          >
                            Danh mục chính
                          </span>
                        )}
                      </td>

                      {/* Trạng thái Menu */}
                      <td style={{ padding: '12px 16px', textAlign: 'center', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        {cat.isMenuItem && !isSub ? (
                          <span
                            style={{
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
                            }}
                          >
                            <Check size={12} strokeWidth={2.5} />
                            <span>Hiện Menu</span>
                          </span>
                        ) : (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '3px 10px',
                              borderRadius: '9999px',
                              fontSize: '10.5px',
                              fontWeight: 600,
                              background: 'var(--mgmt-bg, #F1F5F9)',
                              color: 'var(--mgmt-text-muted, #64748B)',
                              border: '1px solid var(--mgmt-border, #E2E8F0)'
                            }}
                          >
                            Ẩn Menu
                          </span>
                        )}
                      </td>

                      {/* Thứ tự */}
                      <td style={{ padding: '12px 14px', textAlign: 'center', fontWeight: 700, color: 'var(--mgmt-text-main, #334155)', fontFamily: 'monospace', borderRight: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                        {cat.sortOrder ?? 1}
                      </td>

                      {/* Cột Thao tác: Dãy ActionButton chuẩn DEM (đủ 5 nút cho tất cả dòng, nút không dùng bị mờ/disabled) */}
                      <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <ActionButton
                            icon={Eye}
                            title="Xem chi tiết danh mục"
                            variant="view"
                            size="sm"
                            inline
                            onClick={() => handleViewDetail(cat)}
                          />

                          <ActionButton
                            icon={Edit}
                            title="Chỉnh sửa thông tin"
                            variant="edit"
                            size="sm"
                            inline
                            onClick={() => handleOpenEdit(cat)}
                          />

                          <ActionButton
                            icon={SlidersHorizontal}
                            title="Cấu hình hiển thị trang danh mục (Banner & Bố cục)"
                            variant="primary"
                            size="sm"
                            inline
                            onClick={() => handleOpenConfig(cat)}
                          />

                          <ActionButton
                            icon={Plus}
                            title={isSub ? 'Tiểu mục con không thể thêm cấp con tiếp theo' : 'Thêm tiểu mục con vào nhóm này'}
                            variant="add"
                            size="sm"
                            inline
                            disabled={isSub}
                            onClick={isSub ? undefined : () => handleOpenCreate(cat._id)}
                          />

                          <ActionButton
                            icon={cat.isMenuItem ? Unlock : Lock}
                            title={
                              isSub
                                ? 'Tiểu mục hiển thị theo trạng thái của danh mục cha'
                                : cat.isMenuItem
                                  ? 'Tắt hiển thị khỏi menu trang chủ'
                                  : 'Bật hiển thị lên menu trang chủ'
                            }
                            variant="lock"
                            size="sm"
                            inline
                            disabled={isSub}
                            onClick={isSub ? undefined : () => handleToggleMenu(cat)}
                          />

                          <ActionButton
                            icon={Trash2}
                            title="Xóa danh mục này"
                            variant="delete"
                            size="sm"
                            inline
                            onClick={() => setDeleteId(cat._id)}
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px', padding: '20px' }}>
            {paginatedList.map((cat) => {
              const isSub = Boolean(cat.parentId);
              const IconComp = iconMap[cat.icon] || Gift;
              return (
                <div
                  key={cat._id}
                  style={{
                    background: 'var(--mgmt-card-bg, #FFFFFF)',
                    border: '1px solid var(--mgmt-border, #E2E8F0)',
                    borderRadius: '16px',
                    padding: '16px',
                    boxShadow: 'var(--mgmt-shadow-sm)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <div
                        style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '12px',
                          background: isSub ? 'var(--mgmt-bg, #F8FAFC)' : 'var(--mgmt-accent-subtle, #EFF6FF)',
                          border: isSub ? '1px solid var(--mgmt-border, #CBD5E1)' : '1.5px solid var(--mgmt-accent, #2563EB)',
                          color: isSub ? 'var(--mgmt-navy, #1E3A8A)' : 'var(--mgmt-accent, #2563EB)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <IconComp size={20} strokeWidth={2.4} />
                      </div>
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: '9999px',
                          fontSize: '10px',
                          fontWeight: 700,
                          background: isSub ? 'var(--mgmt-accent-subtle, #EFF6FF)' : 'var(--mgmt-accent, #2563EB)',
                          color: isSub ? 'var(--mgmt-accent, #2563EB)' : '#FFFFFF'
                        }}
                      >
                        {isSub ? 'Tiểu mục' : 'Danh mục chính'}
                      </span>
                    </div>

                    <h4 style={{ fontSize: '14px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)', marginBottom: '4px' }}>
                      {cat.name}
                    </h4>
                    <p style={{ fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', marginBottom: '8px' }}>
                      {cat.description || 'Không có mô tả chi tiết'}
                    </p>
                    <div style={{ fontSize: '10.5px', color: 'var(--mgmt-text-muted, #94A3B8)', fontFamily: 'monospace' }}>
                      /{cat.slug}
                    </div>
                  </div>

                  <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid var(--mgmt-border, #F1F5F9)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '11px', fontWeight: 600, color: cat.isMenuItem ? '#16A34A' : 'var(--mgmt-text-muted, #94A3B8)' }}>
                      {cat.isMenuItem ? '● Hiện menu' : '○ Ẩn menu'}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <ActionButton icon={Eye} size="sm" variant="view" onClick={() => handleViewDetail(cat)} />
                      <ActionButton icon={Edit} size="sm" variant="edit" onClick={() => handleOpenEdit(cat)} />
                      <ActionButton icon={SlidersHorizontal} size="sm" variant="primary" title="Cấu hình trang" onClick={() => handleOpenConfig(cat)} />
                      <ActionButton icon={Trash2} size="sm" variant="delete" onClick={() => setDeleteId(cat._id)} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 4. FOOTER PHÂN TRANG CHUẨN DEM - màu sắc theo active theme */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '14px 20px',
            borderTop: '1px solid var(--mgmt-border, #E2E8F0)',
            background: 'var(--mgmt-bg, #FAFAFA)',
            fontSize: '12px',
            color: 'var(--mgmt-text-muted, #475569)'
          }}
        >
          {/* Bên trái: Chọn số lượng dòng & Tổng số */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
              style={{
                padding: '5px 10px',
                borderRadius: '8px',
                border: '1px solid var(--mgmt-border, #CBD5E1)',
                fontSize: '11.5px',
                fontWeight: 600,
                color: 'var(--mgmt-text-main, #334155)',
                background: 'var(--mgmt-card-bg, #FFFFFF)',
                cursor: 'pointer'
              }}
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
            <span>
              Tổng số: <strong style={{ color: 'var(--mgmt-text-main, #0F172A)' }}>{totalItems}</strong> danh mục. Hiển thị {(currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, totalItems)}
            </span>
          </div>

          {/* Bên phải: Nút chuyển trang */}
          <div style={{ display: 'inline-flex', alignItems: 'center', borderRadius: '8px', border: '1px solid var(--mgmt-border, #CBD5E1)', overflow: 'hidden' }}>
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(1)}
              title="Trang đầu"
              style={{
                padding: '6px 9px',
                background: 'var(--mgmt-card-bg, #FFFFFF)',
                border: 'none',
                color: currentPage === 1 ? 'var(--mgmt-border, #CBD5E1)' : 'var(--mgmt-text-main, #334155)',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                borderRight: '1px solid var(--mgmt-border, #E2E8F0)'
              }}
            >
              <ChevronsLeft size={14} />
            </button>
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              title="Trang trước"
              style={{
                padding: '6px 9px',
                background: 'var(--mgmt-card-bg, #FFFFFF)',
                border: 'none',
                color: currentPage === 1 ? 'var(--mgmt-border, #CBD5E1)' : 'var(--mgmt-text-main, #334155)',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                borderRight: '1px solid var(--mgmt-border, #E2E8F0)'
              }}
            >
              <ChevronLeft size={14} />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setCurrentPage(p)}
                style={{
                  padding: '6px 12px',
                  background: currentPage === p ? 'var(--mgmt-accent, #2563EB)' : 'var(--mgmt-card-bg, #FFFFFF)',
                  color: currentPage === p ? '#FFFFFF' : 'var(--mgmt-text-main, #334155)',
                  fontWeight: currentPage === p ? 800 : 600,
                  border: 'none',
                  cursor: 'pointer',
                  borderRight: '1px solid var(--mgmt-border, #E2E8F0)',
                  fontSize: '11.5px'
                }}
              >
                {p}
              </button>
            ))}

            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              title="Trang sau"
              style={{
                padding: '6px 9px',
                background: 'var(--mgmt-card-bg, #FFFFFF)',
                border: 'none',
                color: currentPage === totalPages ? 'var(--mgmt-border, #CBD5E1)' : 'var(--mgmt-text-main, #334155)',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                borderRight: '1px solid var(--mgmt-border, #E2E8F0)'
              }}
            >
              <ChevronRight size={14} />
            </button>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(totalPages)}
              title="Trang cuối"
              style={{
                padding: '6px 9px',
                background: 'var(--mgmt-card-bg, #FFFFFF)',
                border: 'none',
                color: currentPage === totalPages ? 'var(--mgmt-border, #CBD5E1)' : 'var(--mgmt-text-main, #334155)',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer'
              }}
            >
              <ChevronsRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* 5. MODAL XEM CHI TIẾT DANH MỤC */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="Chi Tiết Danh Mục & Tiểu Mục"
      >
        {selectedCat && (
          <div style={{ fontSize: '12.5px', color: 'var(--mgmt-text-main, #0F172A)', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '14px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '14px',
                  background: 'var(--mgmt-accent-subtle, #EFF6FF)',
                  border: '2px solid var(--mgmt-accent, #2563EB)',
                  color: 'var(--mgmt-accent, #2563EB)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                {React.createElement(iconMap[selectedCat.icon] || Gift, { size: 24, strokeWidth: 2.3 })}
              </div>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)' }}>{selectedCat.name}</h3>
                <div style={{ fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', fontFamily: 'monospace' }}>Slug: /{selectedCat.slug}</div>
                <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                  <span style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '9999px',
                    background: selectedCat.parentId ? 'var(--mgmt-accent-subtle, #EFF6FF)' : 'var(--mgmt-accent, #2563EB)',
                    color: selectedCat.parentId ? 'var(--mgmt-accent, #2563EB)' : '#FFFFFF'
                  }}>
                    {selectedCat.parentId ? 'Tiểu mục con' : 'Danh mục chính'}
                  </span>
                  <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '9999px', background: selectedCat.isMenuItem ? '#DCFCE7' : 'var(--mgmt-bg, #F1F5F9)', color: selectedCat.isMenuItem ? '#15803D' : 'var(--mgmt-text-muted, #64748B)' }}>
                    {selectedCat.isMenuItem ? 'Hiện trên Menu' : 'Ẩn Menu'}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <strong style={{ color: 'var(--mgmt-navy, #475569)' }}>Mô tả chi tiết:</strong>
              <p style={{ marginTop: '4px', padding: '10px 12px', background: 'var(--mgmt-card-bg, #FFFFFF)', borderRadius: '10px', border: '1px solid var(--mgmt-border, #E2E8F0)', color: 'var(--mgmt-text-main, #334155)' }}>
                {selectedCat.description || 'Chưa có mô tả cho nhóm quà tặng này.'}
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div style={{ padding: '10px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '10px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                <span style={{ color: 'var(--mgmt-text-muted, #64748B)', fontSize: '11px', display: 'block' }}>Icon cấu hình</span>
                <strong style={{ color: 'var(--mgmt-accent, #2563EB)', fontSize: '13px' }}>{selectedCat.icon || 'Gift'}</strong>
              </div>
              <div style={{ padding: '10px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '10px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                <span style={{ color: 'var(--mgmt-text-muted, #64748B)', fontSize: '11px', display: 'block' }}>Thứ tự hiển thị</span>
                <strong style={{ color: 'var(--mgmt-text-main, #0F172A)', fontSize: '13px' }}>{selectedCat.sortOrder ?? 1}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px', paddingTop: '12px', borderTop: '1px solid var(--mgmt-border, #E2E8F0)' }}>
              <Link to="/admin/categories/icons" style={{ textDecoration: 'none' }}>
                <Button variant="outline" size="sm" icon={Sliders}>
                  Đổi Icon
                </Button>
              </Link>
              <Button onClick={() => setDetailModalOpen(false)} size="sm">
                Đóng
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* 6. MODAL THÊM / CHỈNH SỬA DANH MỤC */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCat ? 'Chỉnh Sửa Danh Mục / Tiểu Mục' : 'Thêm Mới Danh Mục / Tiểu Mục Quà Tặng'}
      >
        <form onSubmit={handleSave} className="space-y-4" style={{ fontSize: '12.5px', color: 'var(--mgmt-text-main, #0F172A)' }}>
          <div style={{ padding: '12px', background: 'var(--mgmt-bg, #F8FAFC)', border: '1px solid var(--mgmt-border, #E2E8F0)', borderRadius: '12px' }}>
            <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 800, color: 'var(--mgmt-navy, #475569)', marginBottom: '8px' }}>
              Phân loại danh mục:
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setForm({ ...form, isCategoryType: 'parent', parentId: '' })}
                style={{
                  padding: '9px 12px',
                  borderRadius: '10px',
                  textAlign: 'left',
                  fontWeight: 700,
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  border: form.isCategoryType === 'parent' ? '1.5px solid var(--mgmt-accent, #2563EB)' : '1px solid var(--mgmt-border, #CBD5E1)',
                  background: form.isCategoryType === 'parent' ? 'var(--mgmt-accent-subtle, #EFF6FF)' : 'var(--mgmt-card-bg, #FFFFFF)',
                  color: form.isCategoryType === 'parent' ? 'var(--mgmt-accent, #2563EB)' : 'var(--mgmt-text-muted, #475569)'
                }}
              >
                <Gift size={16} />
                <div>
                  <div>Danh mục chính</div>
                  <div style={{ fontSize: '10px', fontWeight: 500, color: 'var(--mgmt-text-muted, #64748B)' }}>Menu thanh đầu trang</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setForm({ ...form, isCategoryType: 'sub', parentId: parentCategories[0]?._id || '' })}
                style={{
                  padding: '9px 12px',
                  borderRadius: '10px',
                  textAlign: 'left',
                  fontWeight: 700,
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  border: form.isCategoryType === 'sub' ? '1.5px solid var(--mgmt-accent, #2563EB)' : '1px solid var(--mgmt-border, #CBD5E1)',
                  background: form.isCategoryType === 'sub' ? 'var(--mgmt-accent-subtle, #EFF6FF)' : 'var(--mgmt-card-bg, #FFFFFF)',
                  color: form.isCategoryType === 'sub' ? 'var(--mgmt-accent, #2563EB)' : 'var(--mgmt-text-muted, #475569)'
                }}
              >
                <FolderTree size={16} />
                <div>
                  <div>Tiểu mục con</div>
                  <div style={{ fontSize: '10px', fontWeight: 500, color: 'var(--mgmt-text-muted, #64748B)' }}>Trực thuộc danh mục cha</div>
                </div>
              </button>
            </div>
          </div>

          {form.isCategoryType === 'sub' && (
            <div>
              <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--mgmt-text-main, #334155)', marginBottom: '4px' }}>
                Danh mục cha trực thuộc <span style={{ color: '#EF4444' }}>*</span>
              </label>
              <select
                value={form.parentId}
                onChange={(e) => setForm({ ...form, parentId: e.target.value })}
                required
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--mgmt-border, #CBD5E1)',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--mgmt-text-main, #0F172A)',
                  outline: 'none',
                  background: 'var(--mgmt-card-bg, #FFFFFF)'
                }}
              >
                <option value="">-- Chọn danh mục cha --</option>
                {parentCategories.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <Input
              label="Tên danh mục / tiểu mục"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="VD: Giỏ Quà Tết Sum Vầy"
              required
            />
            <Input
              label="Đường dẫn Slug (Tùy chọn)"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              placeholder="VD: gio-qua-tet-sum-vay"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--mgmt-text-main, #334155)', marginBottom: '4px' }}>
                Biểu tượng Icon
              </label>
              <select
                value={form.icon}
                onChange={(e) => setForm({ ...form, icon: e.target.value })}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--mgmt-border, #CBD5E1)',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--mgmt-text-main, #0F172A)',
                  background: 'var(--mgmt-card-bg, #FFFFFF)'
                }}
              >
                <option value="Gift">🎁 Gift (Quà tặng, Giỏ quà)</option>
                <option value="Package">📦 Package (Hộp quà, Kiện hàng)</option>
                <option value="Wine">🍷 Wine (Rượu vang, Trà)</option>
                <option value="Award">🎗️ Award (Yến sào, Sức khỏe)</option>
                <option value="Sparkles">✨ Sparkles (Hạt & Mứt Tết)</option>
                <option value="Crown">👑 Crown (Quà phong thủy, Hoàng gia)</option>
                <option value="Coffee">☕ Coffee (Cà phê & Trà)</option>
                <option value="Utensils">🍽️ Utensils (Ẩm thực Tết)</option>
                <option value="Tag">🏷️ Tag (Combo, Ưu đãi)</option>
                <option value="Gem">💎 Gem (VIP Cao cấp)</option>
                <option value="Heart">💖 Heart (Tri ân ý nghĩa)</option>
                <option value="Star">⭐ Star (Đặc biệt)</option>
              </select>
            </div>

            <Input
              label="Thứ tự hiển thị"
              type="number"
              value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
            />
          </div>

          <Input
            label="Mô tả danh mục"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Mô tả tóm tắt về nhóm quà tặng này..."
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', paddingTop: '6px' }}>
            {form.isCategoryType === 'parent' && (
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontWeight: 600, color: 'var(--mgmt-text-main, #334155)' }}>
                <input
                  type="checkbox"
                  checked={form.isMenuItem}
                  onChange={(e) => setForm({ ...form, isMenuItem: e.target.checked })}
                />
                Hiện trên Menu thanh điều hướng
              </label>
            )}

            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontWeight: 600, color: 'var(--mgmt-text-main, #334155)' }}>
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              Đang hoạt động (Kích hoạt)
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '14px', borderTop: '1px solid var(--mgmt-border, #E2E8F0)' }}>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit">
              {editingCat ? 'Cập nhật' : 'Lưu danh mục'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* 7. MODAL CẤU HÌNH GIAO DIỆN HIỂN THỊ TRANG DANH MỤC - RỘNG RÃI & CHỌN ẢNH TỪ MÁY */}
      <Modal
        isOpen={configModalOpen}
        onClose={() => setConfigModalOpen(false)}
        title={`Cấu Hình Bố Cục & Banner: ${configuringCat?.name || 'Danh mục'}`}
        size="xl"
        maxWidth="1200px"
      >
        <form onSubmit={handleSaveConfig} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Header hướng dẫn */}
          <div style={{
            padding: '12px 18px',
            background: 'var(--mgmt-accent-subtle, #EFF6FF)',
            borderRadius: '12px',
            border: '1px solid var(--mgmt-accent, #2563EB)',
            fontSize: '12.5px',
            color: 'var(--mgmt-navy, #1E3A8A)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <SlidersHorizontal size={20} style={{ flexShrink: 0, color: 'var(--mgmt-accent, #2563EB)' }} />
            <div>
              <strong>Tùy biến hiển thị cho trang danh mục:</strong> Bạn có thể cấu hình ảnh banner, nội dung quảng bá và sản phẩm nổi bật. Giao diện xem trước bên phải sẽ cập nhật trực tiếp theo từng thay đổi.
            </div>
          </div>

          {/* Grid 2 Cột: Bên trái Nhập liệu - Bên phải Xem trước trực tiếp */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 0.95fr', gap: '24px', alignItems: 'start' }}>
            
            {/* CỘT BÊN TRÁI: CÁC THIẾT LẬP CẤU HÌNH */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Chọn Kiểu Bố Cục */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)', marginBottom: '8px' }}>
                  CHỌN KIỂU BỐ CỤC BANNER:
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  {/* Option 1: Split Showcase */}
                  <div
                    onClick={() => setConfigForm({ ...configForm, layoutType: 'split' })}
                    style={{
                      border: configForm.layoutType === 'split' ? '2px solid var(--mgmt-accent, #2563EB)' : '1px solid var(--mgmt-border, #CBD5E1)',
                      background: configForm.layoutType === 'split' ? 'var(--mgmt-accent-subtle, #EFF6FF)' : 'var(--mgmt-card-bg, #FFFFFF)',
                      borderRadius: '12px',
                      padding: '14px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                      boxShadow: configForm.layoutType === 'split' ? '0 2px 8px rgba(37,99,235,0.15)' : 'none',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '8px',
                      background: configForm.layoutType === 'split' ? 'var(--mgmt-accent, #2563EB)' : '#F1F5F9',
                      color: configForm.layoutType === 'split' ? '#FFFFFF' : '#64748B',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <Columns size={18} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '13px', color: 'var(--mgmt-text-main, #0F172A)' }}>
                        Bố Cục Chia Đôi (Split)
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', marginTop: '2px' }}>
                        Nội dung chữ kết hợp Card ảnh sản phẩm nổi bật bên cạnh
                      </div>
                    </div>
                  </div>

                  {/* Option 2: Full-width Banner */}
                  <div
                    onClick={() => setConfigForm({ ...configForm, layoutType: 'full-banner' })}
                    style={{
                      border: configForm.layoutType === 'full-banner' ? '2px solid var(--mgmt-accent, #2563EB)' : '1px solid var(--mgmt-border, #CBD5E1)',
                      background: configForm.layoutType === 'full-banner' ? 'var(--mgmt-accent-subtle, #EFF6FF)' : 'var(--mgmt-card-bg, #FFFFFF)',
                      borderRadius: '12px',
                      padding: '14px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                      boxShadow: configForm.layoutType === 'full-banner' ? '0 2px 8px rgba(37,99,235,0.15)' : 'none',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '8px',
                      background: configForm.layoutType === 'full-banner' ? 'var(--mgmt-accent, #2563EB)' : '#F1F5F9',
                      color: configForm.layoutType === 'full-banner' ? '#FFFFFF' : '#64748B',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <ImageIcon size={18} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '13px', color: 'var(--mgmt-text-main, #0F172A)' }}>
                        Banner Toàn Chiều Rộng
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--mgmt-text-muted, #64748B)', marginTop: '2px' }}>
                        Một ảnh Banner lớn toàn màn hình, bên dưới là danh sách sản phẩm
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* NẾU CHỌN BỐ CỤC CHIA ĐÔI (SPLIT) */}
              {configForm.layoutType === 'split' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', background: '#FAFAFA', padding: '16px', borderRadius: '14px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                  {/* Hướng bố cục chia đôi */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      VỊ TRÍ NỘI DUNG & ẢNH SẢN PHẨM:
                    </label>
                    <div style={{ display: 'flex', gap: '20px' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', cursor: 'pointer', fontWeight: 600 }}>
                        <input
                          type="radio"
                          name="splitDirection"
                          value="left-text"
                          checked={configForm.splitDirection === 'left-text'}
                          onChange={() => setConfigForm({ ...configForm, splitDirection: 'left-text' })}
                        />
                        Nội dung bên trái — Ảnh bên phải (Mặc định)
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', cursor: 'pointer', fontWeight: 600 }}>
                        <input
                          type="radio"
                          name="splitDirection"
                          value="right-text"
                          checked={configForm.splitDirection === 'right-text'}
                          onChange={() => setConfigForm({ ...configForm, splitDirection: 'right-text' })}
                        />
                        Ảnh bên trái — Nội dung bên phải
                      </label>
                    </div>
                  </div>

                  {/* Thông tin chữ */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <Input
                      label="Huy hiệu nhỏ (Badge)"
                      value={configForm.bannerBadge}
                      onChange={(e) => setConfigForm({ ...configForm, bannerBadge: e.target.value })}
                      placeholder="Vd: ✨ Bộ Sưu Tập Quà Biếu & Quà Tết 2026"
                    />
                    <Input
                      label="Tiêu đề chính (Heading)"
                      value={configForm.bannerTitle}
                      onChange={(e) => setConfigForm({ ...configForm, bannerTitle: e.target.value })}
                      placeholder="Vd: Tuyệt Tác Quà Biếu Trao Trọn Thành Ý"
                    />
                  </div>

                  <Input
                    label="Đoạn mô tả danh mục"
                    value={configForm.bannerSubtitle}
                    onChange={(e) => setConfigForm({ ...configForm, bannerSubtitle: e.target.value })}
                    placeholder="Vd: Đa dạng giỏ quà Tết cao cấp, hộp quà tất niên doanh nghiệp..."
                  />

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <Input
                      label="Mã ưu đãi 1 (Voucher)"
                      value={configForm.promoCode1}
                      onChange={(e) => setConfigForm({ ...configForm, promoCode1: e.target.value })}
                      placeholder="Vd: Mã: TET2026 (Chiết khấu 10% doanh nghiệp)"
                    />
                    <Input
                      label="Mã ưu đãi 2 (Voucher)"
                      value={configForm.promoCode2}
                      onChange={(e) => setConfigForm({ ...configForm, promoCode2: e.target.value })}
                      placeholder="Vd: Mã: FREESHIP (Giao hàng toàn quốc)"
                    />
                  </div>

                  {/* Khung sản phẩm nổi bật */}
                  <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '14px' }}>
                    <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#1E293B', marginBottom: '10px' }}>
                      CARD SẢN PHẨM NỔI BẬT:
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '12px' }}>
                      <Input
                        label="Tên sản phẩm nổi bật"
                        value={configForm.featuredProductName}
                        onChange={(e) => setConfigForm({ ...configForm, featuredProductName: e.target.value })}
                        placeholder="Vd: Hộp Quà Tết Phú Quý VIP"
                      />
                      <Input
                        label="Giá bán hiển thị (VNĐ)"
                        type="number"
                        value={configForm.featuredProductPrice}
                        onChange={(e) => setConfigForm({ ...configForm, featuredProductPrice: Number(e.target.value) })}
                        placeholder="1250000"
                      />
                    </div>

                    {/* Chọn ảnh từ máy tính (Local File Picker) */}
                    <div style={{ marginTop: '12px' }}>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                        ẢNH SẢN PHẨM NỔI BẬT (CHỌN TỪ MÁY TÍNH):
                      </label>
                      <input
                        type="file"
                        id="featuredImgUploadInput"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => handleLocalImageSelect(e, 'featuredProductImage')}
                      />
                      
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '14px',
                        padding: '12px',
                        borderRadius: '10px',
                        border: '1.5px dashed var(--mgmt-border, #CBD5E1)',
                        background: '#FFFFFF'
                      }}>
                        {configForm.featuredProductImage ? (
                          <>
                            <img
                              src={configForm.featuredProductImage}
                              alt="Preview"
                              style={{ width: '80px', height: '65px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: '12px', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                                ✓ Đã tải ảnh lên thành công
                              </div>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <button
                                  type="button"
                                  onClick={() => document.getElementById('featuredImgUploadInput')?.click()}
                                  style={{
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    padding: '5px 12px',
                                    borderRadius: '6px',
                                    border: '1px solid var(--mgmt-accent, #2563EB)',
                                    background: 'var(--mgmt-accent-subtle, #EFF6FF)',
                                    color: 'var(--mgmt-accent, #2563EB)',
                                    cursor: 'pointer'
                                  }}
                                >
                                  Đổi ảnh khác từ máy
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfigForm(prev => ({ ...prev, featuredProductImage: '' }))}
                                  style={{
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    padding: '5px 10px',
                                    borderRadius: '6px',
                                    border: '1px solid #FECACA',
                                    background: '#FEF2F2',
                                    color: '#DC2626',
                                    cursor: 'pointer'
                                  }}
                                >
                                  Xóa ảnh
                                </button>
                              </div>
                            </div>
                          </>
                        ) : (
                          <div
                            onClick={() => document.getElementById('featuredImgUploadInput')?.click()}
                            style={{
                              width: '100%',
                              textAlign: 'center',
                              padding: '16px 12px',
                              cursor: 'pointer',
                              color: 'var(--mgmt-accent, #2563EB)'
                            }}
                          >
                            <Upload size={24} style={{ margin: '0 auto 6px', display: 'block' }} />
                            <span style={{ fontSize: '12.5px', fontWeight: 700 }}>
                              Bấm để chọn ảnh từ máy tính của bạn
                            </span>
                            <span style={{ fontSize: '11px', color: '#64748B', display: 'block', marginTop: '2px' }}>
                              Hỗ trợ JPG, PNG, WEBP (Tối đa 15MB)
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* NẾU CHỌN BANNER TOÀN CHIỀU RỘNG (FULL-BANNER) */}
              {configForm.layoutType === 'full-banner' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', background: '#FAFAFA', padding: '16px', borderRadius: '14px', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
                  {/* Chọn ảnh banner từ máy tính */}
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      ẢNH BANNER LỚN TOÀN MÀN HÌNH (CHỌN TỪ MÁY TÍNH):
                    </label>
                    <input
                      type="file"
                      id="bannerImgUploadInput"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => handleLocalImageSelect(e, 'bannerImage')}
                    />

                    <div style={{
                      padding: '12px',
                      borderRadius: '10px',
                      border: '1.5px dashed var(--mgmt-border, #CBD5E1)',
                      background: '#FFFFFF'
                    }}>
                      {configForm.bannerImage ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                          <img
                            src={configForm.bannerImage}
                            alt="Banner Preview"
                            style={{ width: '140px', height: '65px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '12px', fontWeight: 700, color: '#0F172A', marginBottom: '4px' }}>
                              ✓ Đã chọn ảnh banner từ máy tính
                            </div>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button
                                type="button"
                                onClick={() => document.getElementById('bannerImgUploadInput')?.click()}
                                style={{
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  padding: '5px 12px',
                                  borderRadius: '6px',
                                  border: '1px solid var(--mgmt-accent, #2563EB)',
                                  background: 'var(--mgmt-accent-subtle, #EFF6FF)',
                                  color: 'var(--mgmt-accent, #2563EB)',
                                  cursor: 'pointer'
                                }}
                              >
                                Đổi ảnh banner khác
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfigForm(prev => ({ ...prev, bannerImage: '' }))}
                                style={{
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  padding: '5px 10px',
                                  borderRadius: '6px',
                                  border: '1px solid #FECACA',
                                  background: '#FEF2F2',
                                  color: '#DC2626',
                                  cursor: 'pointer'
                                }}
                              >
                                Xóa ảnh
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() => document.getElementById('bannerImgUploadInput')?.click()}
                          style={{
                            width: '100%',
                            textAlign: 'center',
                            padding: '20px 12px',
                            cursor: 'pointer',
                            color: 'var(--mgmt-accent, #2563EB)'
                          }}
                        >
                          <Upload size={26} style={{ margin: '0 auto 6px', display: 'block' }} />
                          <span style={{ fontSize: '13px', fontWeight: 700 }}>
                            Bấm để chọn file ảnh Banner từ máy tính của bạn
                          </span>
                          <span style={{ fontSize: '11px', color: '#64748B', display: 'block', marginTop: '2px' }}>
                            Kích thước đề xuất: 1920x600px hoặc 1600x500px (Tối đa 15MB)
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <Input
                      label="Tiêu đề chữ phủ trên Banner (Tùy chọn)"
                      value={configForm.bannerTitle}
                      onChange={(e) => setConfigForm({ ...configForm, bannerTitle: e.target.value })}
                      placeholder="Để trống nếu ảnh đã có chữ sẵn"
                    />
                    <Input
                      label="Mô tả phụ phủ trên Banner (Tùy chọn)"
                      value={configForm.bannerSubtitle}
                      onChange={(e) => setConfigForm({ ...configForm, bannerSubtitle: e.target.value })}
                      placeholder="Vd: Bộ sưu tập quà Tết thượng hạng 2026"
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '6px' }}>
                        Chiều cao Banner:
                      </label>
                      <select
                        value={configForm.bannerHeight}
                        onChange={(e) => setConfigForm({ ...configForm, bannerHeight: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid var(--mgmt-border, #CBD5E1)',
                          fontSize: '12.5px',
                          background: '#FFFFFF'
                        }}
                      >
                        <option value="340px">Vừa phải (340px)</option>
                        <option value="420px">Tiêu chuẩn sang trọng (420px)</option>
                        <option value="500px">Toàn cảnh điện ảnh (500px)</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '6px' }}>
                        Lớp phủ màu nền (Overlay):
                      </label>
                      <select
                        value={configForm.bannerOverlay}
                        onChange={(e) => setConfigForm({ ...configForm, bannerOverlay: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid var(--mgmt-border, #CBD5E1)',
                          fontSize: '12.5px',
                          background: '#FFFFFF'
                        }}
                      >
                        <option value="wine-dark">Gradient đỏ rượu vang thương hiệu</option>
                        <option value="subtle">Phủ tối điện ảnh (35%)</option>
                        <option value="none">Trong suốt (nguyên bản ảnh gốc)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* CỘT BÊN PHẢI: XEM TRƯỚC TRỰC QUAN (STICKY LIVE PREVIEW MOCKUP) */}
            <div style={{ position: 'sticky', top: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)' }}>
                  XEM TRƯỚC BỐ CỤC TRANG BÁN HÀNG:
                </span>
                <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--mgmt-accent, #2563EB)', background: 'var(--mgmt-accent-subtle, #EFF6FF)', padding: '2px 8px', borderRadius: '10px' }}>
                  Live Real-time
                </span>
              </div>

              <div style={{
                borderRadius: '16px',
                border: '1.5px solid var(--mgmt-border, #CBD5E1)',
                overflow: 'hidden',
                background: '#FDFBF7',
                boxShadow: '0 8px 24px rgba(0,0,0,0.08)'
              }}>
                {configForm.layoutType === 'split' ? (
                  <div style={{
                    padding: '20px',
                    background: 'linear-gradient(135deg, #FDFBF7 0%, #FFF5E4 50%, #F8E7C8 100%)',
                    display: 'flex',
                    flexDirection: configForm.splitDirection === 'right-text' ? 'row-reverse' : 'row',
                    gap: '16px',
                    alignItems: 'center'
                  }}>
                    {/* Phần chữ */}
                    <div style={{ flex: 1.2 }}>
                      {configForm.bannerBadge && (
                        <span style={{
                          display: 'inline-block',
                          padding: '2px 8px',
                          borderRadius: '9999px',
                          background: '#FFFFFF',
                          border: '1px solid #731328',
                          color: '#731328',
                          fontSize: '9px',
                          fontWeight: 700,
                          marginBottom: '6px'
                        }}>
                          {configForm.bannerBadge}
                        </span>
                      )}
                      <div style={{ fontSize: '14px', fontWeight: 900, color: '#731328', lineHeight: '1.2', marginBottom: '4px' }}>
                        {configForm.bannerTitle || 'Tiêu Đề Danh Mục Quà Tặng'}
                      </div>
                      <div style={{ fontSize: '10px', color: '#4A2028', lineHeight: '1.3', marginBottom: '8px' }}>
                        {configForm.bannerSubtitle || 'Mô tả chi tiết về nhóm quà tặng...'}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {configForm.promoCode1 && (
                          <span style={{ fontSize: '8.5px', padding: '2px 6px', background: '#FFFFFF', border: '1px dashed #731328', borderRadius: '4px', color: '#731328' }}>
                            {configForm.promoCode1}
                          </span>
                        )}
                        {configForm.promoCode2 && (
                          <span style={{ fontSize: '8.5px', padding: '2px 6px', background: '#FFFFFF', border: '1px dashed #731328', borderRadius: '4px', color: '#731328' }}>
                            {configForm.promoCode2}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Card sản phẩm nổi bật */}
                    <div style={{ flex: 0.8, position: 'relative', borderRadius: '12px', overflow: 'hidden', border: '2px solid #FFFFFF', boxShadow: '0 4px 14px rgba(115,19,40,0.18)' }}>
                      <img
                        src={configForm.featuredProductImage || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=400&q=80'}
                        alt="Featured"
                        style={{ width: '100%', height: '110px', objectFit: 'cover' }}
                      />
                      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'rgba(115,19,40,0.92)', color: '#FDEFD6', padding: '5px 8px', fontSize: '9px', display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ fontWeight: 700 }}>{configForm.featuredProductName || 'Sản phẩm VIP'}</span>
                        <span style={{ fontWeight: 800, color: '#FFD166' }}>{(configForm.featuredProductPrice || 1250000).toLocaleString('vi-VN')} ₫</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={{
                    position: 'relative',
                    height: '160px',
                    backgroundImage: `url(${configForm.bannerImage || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80'})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '20px'
                  }}>
                    <div style={{
                      position: 'absolute',
                      inset: 0,
                      background: configForm.bannerOverlay === 'wine-dark'
                        ? 'linear-gradient(90deg, rgba(88,14,30,0.88) 0%, rgba(115,19,40,0.55) 100%)'
                        : configForm.bannerOverlay === 'subtle'
                        ? 'rgba(0,0,0,0.42)'
                        : 'transparent'
                    }} />
                    <div style={{ position: 'relative', zIndex: 2, color: '#FFFFFF' }}>
                      <div style={{ fontSize: '15px', fontWeight: 900, textShadow: '0 2px 6px rgba(0,0,0,0.5)' }}>
                        {configForm.bannerTitle || configuringCat?.name || 'Banner Toàn Chiều Rộng'}
                      </div>
                      <div style={{ fontSize: '11px', opacity: 0.95, marginTop: '4px', textShadow: '0 1px 4px rgba(0,0,0,0.5)' }}>
                        {configForm.bannerSubtitle || 'Bên dưới sẽ là danh sách các sản phẩm thuộc danh mục này'}
                      </div>
                    </div>
                  </div>
                )}

                {/* Mô phỏng danh sách sản phẩm bên dưới */}
                <div style={{ padding: '12px', background: '#FFFFFF', borderTop: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748B', marginBottom: '8px' }}>
                    DANH SÁCH SẢN PHẨM BÊN DƯỚI:
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                    {[1, 2, 3].map((item) => (
                      <div key={item} style={{ background: '#F8FAFC', borderRadius: '6px', padding: '6px', border: '1px solid #E2E8F0', textAlign: 'center' }}>
                        <div style={{ width: '100%', height: '35px', background: '#E2E8F0', borderRadius: '4px', marginBottom: '4px' }} />
                        <div style={{ width: '80%', height: '6px', background: '#CBD5E1', borderRadius: '3px', margin: '0 auto 2px' }} />
                        <div style={{ width: '50%', height: '5px', background: '#94A3B8', borderRadius: '3px', margin: '0 auto' }} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '14px', borderTop: '1px solid var(--mgmt-border, #E2E8F0)' }}>
            <Button variant="outline" type="button" onClick={() => setConfigModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={savingConfig}>
              Lưu cấu hình trang
            </Button>
          </div>
        </form>
      </Modal>

      {/* 8. XÁC NHẬN XÓA */}
      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Xác nhận xóa danh mục"
        message="Bạn có chắc chắn muốn xóa danh mục này? Nếu là danh mục chính, toàn bộ các tiểu mục con bên trong cũng sẽ được xóa."
      />
    </div>
  );
};

export default CategoryManagement;
