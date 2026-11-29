import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Palette, Sliders, ArrowLeft, Check, RotateCcw,
  Gift, Package, Wine, Award, Sparkles, Crown, Coffee, Utensils,
  Tag, Gem, Heart, Star, Eye, Edit, Trash2, Lock, Plus, CheckCircle2
} from 'lucide-react';
import { productApi } from '../../api/product.api';
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader';
import ActionButton from '../../components/common/ActionButton';
import Loading from '../../components/common/Loading';

// Danh sách thư viện icon sẵn có
const AVAILABLE_ICONS = [
  { id: 'Gift', label: 'Quà tặng', icon: Gift },
  { id: 'Package', label: 'Hộp quà', icon: Package },
  { id: 'Wine', label: 'Rượu vang', icon: Wine },
  { id: 'Award', label: 'Yến sào', icon: Award },
  { id: 'Sparkles', label: 'Hạt & Mứt', icon: Sparkles },
  { id: 'Crown', label: 'Phong thủy', icon: Crown },
  { id: 'Coffee', label: 'Cà phê & Trà', icon: Coffee },
  { id: 'Utensils', label: 'Ẩm thực Tết', icon: Utensils },
  { id: 'Tag', label: 'Mã & Combo', icon: Tag },
  { id: 'Gem', label: 'VIP Cao cấp', icon: Gem },
  { id: 'Heart', label: 'Tri ân ý nghĩa', icon: Heart },
  { id: 'Star', label: 'Đặc biệt', icon: Star }
];

const CategoryIconConfig = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  
  // Trạng thái kiểm thử mẫu ActionButton
  const [demoSize, setDemoSize] = useState('sm');
  const [demoInline, setDemoInline] = useState(true);
  const [demoFeedback, setDemoFeedback] = useState('Chưa có thao tác nào');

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

  const handleUpdateIcon = async (catId, newIcon) => {
    setSavingId(catId);
    try {
      await productApi.updateCategory(catId, { icon: newIcon });
      setCategories(prev => prev.map(c => c._id === catId ? { ...c, icon: newIcon } : c));
      setSuccessMsg(`Đã cập nhật icon ${newIcon} cho danh mục thành công!`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      alert(err.message || 'Lỗi cập nhật icon');
    } finally {
      setSavingId(null);
    }
  };

  const getIconComp = (iconName) => {
    const item = AVAILABLE_ICONS.find(i => i.id === iconName);
    return item ? item.icon : Gift;
  };

  return (
    <div>
      {/* 1. Header & Action controls */}
      <PageHeader
        title="Cấu Hình Icon & Action Button Danh Mục"
        icon={Sliders}
        actions={
          <>
            <Link to="/admin/categories" style={{ textDecoration: 'none' }}>
              <PageHeaderButton
                variant="secondary"
                icon={ArrowLeft}
                label="Quay lại danh sách"
              />
            </Link>
            <PageHeaderButton
              variant="primary"
              icon={RotateCcw}
              label="Tải lại dữ liệu"
              onClick={fetchCategories}
            />
          </>
        }
      />

      {successMsg && (
        <div style={{
          padding: '12px 16px',
          borderRadius: '14px',
          background: '#F0FDF4',
          border: '1px solid #BBF7D0',
          color: '#16A34A',
          fontSize: '12.5px',
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '18px',
          boxShadow: '0 2px 6px rgba(34, 197, 94, 0.1)'
        }}>
          <CheckCircle2 size={16} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* 2. KHU VỰC 1: TRÌNH DIỄN VÀ TEST CÁC MẪU ACTION BUTTON CHUẨN DEM */}
      <div style={{
        background: 'var(--mgmt-card-bg, #FFFFFF)',
        border: '1px solid var(--mgmt-border, #E2E8F0)',
        borderRadius: '18px',
        padding: '20px',
        marginBottom: '24px',
        boxShadow: 'var(--mgmt-shadow)'
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '16px', borderBottom: '1px solid var(--mgmt-border, #F1F5F9)', paddingBottom: '12px' }}>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Palette size={18} color="var(--mgmt-accent, #2563EB)" />
              Bộ Mẫu & Trình Thử Nghiệm Nút Thao Tác (Action Buttons)
            </h3>
            <p style={{ fontSize: '11.5px', color: 'var(--mgmt-text-muted, #64748B)', marginTop: '2px' }}>
              Bố cục và styles chuẩn DEM: bo góc đa lớp, viền màu thanh lịch, tự động thích ứng với bảng màu đang chọn
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-text-main, #475569)' }}>Kích thước:</span>
            {['sm', 'md', 'lg'].map(sz => (
              <button
                key={sz}
                onClick={() => setDemoSize(sz)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '10px',
                  fontSize: '11px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  border: demoSize === sz ? '1.5px solid var(--mgmt-accent, #2563EB)' : '1px solid var(--mgmt-border, #CBD5E1)',
                  background: demoSize === sz ? 'var(--mgmt-accent-subtle, #EFF6FF)' : 'var(--mgmt-card-bg, #FFFFFF)',
                  color: demoSize === sz ? 'var(--mgmt-accent, #2563EB)' : 'var(--mgmt-text-muted, #64748B)',
                  cursor: 'pointer'
                }}
              >
                {sz}
              </button>
            ))}

            <button
              onClick={() => setDemoInline(!demoInline)}
              style={{
                marginLeft: '8px',
                padding: '5px 12px',
                borderRadius: '10px',
                fontSize: '11px',
                fontWeight: 700,
                border: '1px solid var(--mgmt-border, #CBD5E1)',
                background: demoInline ? 'var(--mgmt-bg, #F8FAFC)' : 'var(--mgmt-accent-subtle, #EFF6FF)',
                color: demoInline ? 'var(--mgmt-text-muted, #475569)' : 'var(--mgmt-accent, #2563EB)',
                cursor: 'pointer'
              }}
            >
              {demoInline ? 'Dạng Inline (Ngang)' : 'Dạng Kèm Nhãn Chữ'}
            </button>
          </div>
        </div>

        {/* Danh sách các nút hành động mẫu */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center', padding: '10px 0' }}>
          <ActionButton
            icon={Eye}
            label="Chi tiết"
            title="Xem chi tiết danh mục"
            variant="view"
            size={demoSize}
            inline={demoInline}
            onClick={() => setDemoFeedback('Bạn vừa bấm nút: Xem chi tiết (variant="view")')}
          />
          <ActionButton
            icon={Edit}
            label="Sửa"
            title="Chỉnh sửa thông tin"
            variant="edit"
            size={demoSize}
            inline={demoInline}
            onClick={() => setDemoFeedback('Bạn vừa bấm nút: Chỉnh sửa (variant="edit")')}
          />
          <ActionButton
            icon={Plus}
            label="Thêm con"
            title="Thêm tiểu mục con"
            variant="add"
            size={demoSize}
            inline={demoInline}
            onClick={() => setDemoFeedback('Bạn vừa bấm nút: Thêm tiểu mục con (variant="add")')}
          />
          <ActionButton
            icon={Lock}
            label="Khóa/Bật"
            title="Bật / Ẩn trên menu"
            variant="lock"
            size={demoSize}
            inline={demoInline}
            onClick={() => setDemoFeedback('Bạn vừa bấm nút: Bật/Ẩn Menu (variant="lock")')}
          />
          <ActionButton
            icon={Check}
            label="Kích hoạt"
            title="Kích hoạt trạng thái"
            variant="success"
            size={demoSize}
            inline={demoInline}
            onClick={() => setDemoFeedback('Bạn vừa bấm nút: Kích hoạt (variant="success")')}
          />
          <ActionButton
            icon={Trash2}
            label="Xóa"
            title="Xóa danh mục"
            variant="delete"
            size={demoSize}
            inline={demoInline}
            onClick={() => setDemoFeedback('Bạn vừa bấm nút: Xóa danh mục (variant="delete")')}
          />
        </div>

        <div style={{ marginTop: '12px', padding: '8px 12px', background: 'var(--mgmt-bg, #F8FAFC)', borderRadius: '10px', fontSize: '11.5px', color: 'var(--mgmt-text-muted, #475569)', border: '1px solid var(--mgmt-border, #E2E8F0)' }}>
          <strong>Kết quả tương tác test:</strong> <span style={{ color: 'var(--mgmt-accent, #2563EB)' }}>{demoFeedback}</span>
        </div>
      </div>

      {/* 3. KHU VỰC 2: CẤU HÌNH ICON TRỰC TIẾP CHO TỪNG DANH MỤC */}
      <div style={{
        background: 'var(--mgmt-card-bg, #FFFFFF)',
        border: '1px solid var(--mgmt-border, #E2E8F0)',
        borderRadius: '18px',
        overflow: 'hidden',
        boxShadow: 'var(--mgmt-shadow)'
      }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--mgmt-border, #E2E8F0)', background: 'var(--mgmt-accent-subtle, #FAFAFA)' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--mgmt-navy, #0F172A)' }}>
            Bảng Gán Icon Cho Toàn Bộ Danh Mục & Tiểu Mục Bán Hàng
          </h3>
          <p style={{ fontSize: '11.5px', color: 'var(--mgmt-text-muted, #64748B)', marginTop: '2px' }}>
            Click chọn icon tương ứng để thay đổi trực tiếp biểu tượng đại diện của từng mục trên hệ thống
          </p>
        </div>

        {loading ? (
          <div style={{ padding: '40px' }}><Loading text="Đang tải danh mục..." /></div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12.5px' }}>
              <thead>
                <tr style={{ background: 'var(--mgmt-bg, #F8FAFC)', borderBottom: '1px solid var(--mgmt-border, #E2E8F0)', color: 'var(--mgmt-text-muted, #475569)', fontSize: '11px', textTransform: 'uppercase', fontWeight: 800 }}>
                  <th style={{ padding: '12px 18px', width: '60px' }}>STT</th>
                  <th style={{ padding: '12px 18px' }}>Tên Danh Mục / Tiểu Mục</th>
                  <th style={{ padding: '12px 18px', textAlign: 'center', width: '110px' }}>Icon Hiện Tại</th>
                  <th style={{ padding: '12px 18px' }}>Chọn Icon Mới (Click để đổi ngay)</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat, idx) => {
                  const isSub = Boolean(cat.parentId);
                  const CurrentIcon = getIconComp(cat.icon);
                  const isUpdating = savingId === cat._id;

                  return (
                    <tr
                      key={cat._id}
                      style={{
                        borderBottom: '1px solid var(--mgmt-border, #F1F5F9)',
                        background: isSub ? 'var(--mgmt-bg, #FAFAFA)' : 'var(--mgmt-card-bg, #FFFFFF)',
                        transition: 'background 0.15s'
                      }}
                    >
                      {/* STT */}
                      <td style={{ padding: '12px 18px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 600 }}>
                        {idx + 1}
                      </td>

                      {/* Tên */}
                      <td style={{ padding: '12px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {isSub && (
                            <span style={{ color: 'var(--mgmt-text-muted, #94A3B8)', fontSize: '12px', marginLeft: '12px' }}>↳</span>
                          )}
                          <div>
                            <span style={{ fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)' }}>{cat.name}</span>
                            <span style={{
                              marginLeft: '8px',
                              padding: '2px 8px',
                              borderRadius: '9999px',
                              fontSize: '9.5px',
                              fontWeight: 700,
                              background: isSub ? 'var(--mgmt-accent-subtle, #EDE9FE)' : 'var(--mgmt-accent-subtle, #EFF6FF)',
                              border: isSub ? '1px solid var(--mgmt-border, #CBD5E1)' : '1px solid var(--mgmt-accent, #2563EB)',
                              color: 'var(--mgmt-accent, #2563EB)'
                            }}>
                              {isSub ? 'Tiểu mục' : 'Danh mục chính'}
                            </span>
                            <div style={{ fontSize: '10.5px', color: 'var(--mgmt-text-muted, #94A3B8)', fontFamily: 'monospace' }}>
                              /{cat.slug}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Icon hiện tại */}
                      <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                        <div style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '12px',
                          margin: '0 auto',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: 'var(--mgmt-accent-subtle, #EFF6FF)',
                          border: '1.5px solid var(--mgmt-accent, #2563EB)',
                          color: 'var(--mgmt-accent, #2563EB)',
                          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.08)'
                        }}>
                          <CurrentIcon size={18} strokeWidth={2.4} />
                        </div>
                        <span style={{ fontSize: '10px', color: 'var(--mgmt-text-muted, #64748B)', fontWeight: 600, display: 'block', marginTop: '3px' }}>
                          {cat.icon || 'Gift'}
                        </span>
                      </td>

                      {/* Chọn icon mới */}
                      <td style={{ padding: '12px 18px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                          {AVAILABLE_ICONS.map((item) => {
                            const isSelected = cat.icon === item.id;
                            const ItemIcon = item.icon;

                            return (
                              <button
                                key={item.id}
                                disabled={isUpdating}
                                onClick={() => handleUpdateIcon(cat._id, item.id)}
                                title={`${item.label} (${item.id})`}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '5px 9px',
                                  borderRadius: '9px',
                                  fontSize: '11px',
                                  fontWeight: isSelected ? 800 : 600,
                                  background: isSelected ? 'var(--mgmt-accent-subtle, #EFF6FF)' : 'var(--mgmt-card-bg, #FFFFFF)',
                                  border: isSelected ? '1.5px solid var(--mgmt-accent, #2563EB)' : '1px solid var(--mgmt-border, #E2E8F0)',
                                  color: isSelected ? 'var(--mgmt-accent, #2563EB)' : 'var(--mgmt-text-main, #475569)',
                                  cursor: 'pointer',
                                  transition: 'all 0.15s'
                                }}
                              >
                                <ItemIcon size={13} strokeWidth={2.2} />
                                <span>{item.label}</span>
                                {isSelected && <Check size={11} strokeWidth={3} />}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default CategoryIconConfig;
