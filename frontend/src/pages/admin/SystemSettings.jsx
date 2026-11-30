import React, { useState, useEffect } from 'react';
import { 
  Palette, Sliders, Save, Check, Layout, Store, 
  Truck, ShieldCheck, CheckCircle2, RotateCw, Sparkles,
  Info, Type, Image as ImageIcon, Tag, Eye
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { reportApi } from '../../api/report.api';

const SystemSettings = () => {
  const [settings, setSettings] = useState({
    storeName: 'SOLIX QUÀ TẶNG DOANH NGHIỆP & TẾT CAO CẤP',
    hotline: '1900 888 999',
    email: 'contact@solixgifts.vn',
    address: 'Tầng 12, Tòa nhà CMC Tower, Phố Duy Tân, Cầu Giấy, Hà Nội',
    deliveryFee: 25000,
    freeShippingThreshold: 500000,
    bannerHeadline: 'Tuyệt Tác Quà Biếu Trao Trọn Thành Ý',
    bannerSubline: 'Bộ sưu tập giỏ quà tết, yến sào & rượu vang hảo hạng - Giao nhanh toàn quốc',
    themeConfig: {
      managementTheme: 'saas-enterprise',
      sidebarLayout: 'default',
      primaryColor: '#2563EB',
      accentColor: '#3B82F6'
    },
    heroBanner: {
      badgeText: 'BỘ SƯU TẬP QUÀ BIẾU & QUÀ TẾT 2026',
      headlinePart1: 'Tuyệt Tác Quà Biếu',
      headlinePart2: 'Trao Trọn Thành Ý',
      description: 'Đa dạng giỏ quà Tết cao cấp, hộp quà tất niên doanh nghiệp, rượu vang nhập khẩu và yến sào Khánh Hòa. Đóng gói hộp gấm sang trọng, xuất hóa đơn VAT và giao quà tận nơi đúng hẹn.',
      promoCode1: 'Mã: TET2026 (Chiết khấu 10% doanh nghiệp)',
      promoCode2: 'Mã: FREESHIP (Giao hàng toàn quốc)',
      imageUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80',
      badgeTitle: 'Set Quà Tết Hoàng Gia',
      badgePrice: '1.250.000 ₫',
      fontFamily: 'plus-jakarta'
    }
  });

  const [loading, setLoading] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    // Load initial theme from localStorage if available
    const savedTheme = localStorage.getItem('solix_mgmt_theme') || 'saas-enterprise';
    reportApi.getSettings()
      .then(res => {
        if (res.data) {
          setSettings(prev => ({
            ...prev,
            ...res.data,
            themeConfig: {
              ...prev.themeConfig,
              ...(res.data.themeConfig || {}),
              managementTheme: savedTheme || res.data.themeConfig?.managementTheme || 'saas-enterprise'
            },
            heroBanner: {
              ...prev.heroBanner,
              ...(res.data.heroBanner || {})
            }
          }));
        }
      })
      .catch(console.error);
  }, []);

  const handleThemeChange = (themeName) => {
    setSettings(prev => ({
      ...prev,
      themeConfig: { ...prev.themeConfig, managementTheme: themeName }
    }));
    document.body.setAttribute('data-mgmt-theme', themeName);
    localStorage.setItem('solix_mgmt_theme', themeName);
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      await reportApi.updateSettings(settings);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      alert(err.message || 'Lỗi lưu cấu hình');
    } finally {
      setLoading(false);
    }
  };

  const themesList = [
    {
      id: 'saas-enterprise',
      name: 'Dashboard, Kho, Doanh Nghiệp, SaaS (Màu Chính)',
      tag: 'Khuyên Dùng Chuẩn DEM',
      desc: 'Trắng xám · Xám nhạt · Xanh dương · Xanh navy · Đen xanh',
      colors: ['#F8FAFC', '#E2E8F0', '#2563EB', '#1E3A8A', '#0F172A']
    },
    {
      id: 'financial-slate',
      name: 'Quản Lý Tài Chính, Kho Hàng & Sản Phẩm',
      tag: 'Tối Giản Chuẩn Mực',
      desc: 'Trắng · Xám sáng · Xám · Xám đậm · Đen than',
      colors: ['#FFFFFF', '#F3F4F6', '#9CA3AF', '#4B5563', '#111827']
    },
    {
      id: 'ocean-sky',
      name: 'Trắng Xanh Biển, Sky & Navy',
      tag: 'Tươi Sáng Hiện Đại',
      desc: 'Trắng xanh biển · Xanh nhạt · Sky · Xanh biển · Navy',
      colors: ['#F0F9FF', '#E0F2FE', '#38BDF8', '#0284C7', '#0C4A6E']
    },
    {
      id: 'brand-warm',
      name: 'Website Thương Hiệu, Bán Hàng & Nội Thất',
      tag: 'Ấm Áp Sang Trọng',
      desc: 'Vàng kem nhạt · Be ấm · Nâu đất · Đỏ vang ấm · Nâu than',
      colors: ['#FDFBF7', '#F5EBE1', '#8C6D62', '#731328', '#2A1016']
    }
  ];

  const currentTheme = settings.themeConfig?.managementTheme || 'saas-enterprise';

  return (
    <div style={{ background: 'var(--mgmt-bg, #FFFFFF)', minHeight: '100%', paddingBottom: '40px' }}>
      {/* 1. Page Header */}
      <PageHeader
        title="Tùy Biến Bố Cục & Màu Sắc Hệ Thống"
        icon={Sliders}
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Button
              variant="primary"
              size="sm"
              icon={Save}
              loading={loading}
              onClick={handleSave}
            >
              Lưu tất cả cấu hình
            </Button>
          </div>
        }
      />

      {/* 2. Success Alert Banner */}
      {savedNotice && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '12px 16px',
          marginBottom: '20px',
          borderRadius: '8px',
          background: '#ECFDF5',
          border: '1px solid #A7F3D0',
          color: '#065F46',
          fontSize: '13px',
          fontWeight: 600,
          boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <CheckCircle2 size={18} color="#059669" />
          <span>✓ Cấu hình hệ thống và giao diện đã được lưu thành công trên máy chủ!</span>
        </div>
      )}

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* 3. Section 1: Themes & Color Palette */}
        <div style={{
          background: 'var(--mgmt-card-bg, #FFFFFF)',
          border: '1px solid var(--mgmt-border, #E2E8F0)',
          borderRadius: '8px',
          padding: '24px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
            <h3 style={{
              fontSize: '15px',
              fontWeight: 700,
              color: 'var(--mgmt-navy, #1E293B)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              margin: 0
            }}>
              <Palette size={18} color="var(--mgmt-accent, #3B82F6)" />
              Bộ Bảng Màu Giao Diện Quản Trị (Design System DEM)
            </h3>
            <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 500 }}>
              Áp dụng tức thì khi nhấp chuột
            </span>
          </div>
          <p style={{ fontSize: '12px', color: '#64748B', margin: '4px 0 16px 0' }}>
            Hệ thống tuân thủ bảng màu chuẩn 5 sắc độ gồm cột mẫu và các sắc thái nền trắng tinh tế theo bản mẫu DEM.
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '16px'
          }}>
            {themesList.map((t) => {
              const isActive = currentTheme === t.id;
              return (
                <div
                  key={t.id}
                  onClick={() => handleThemeChange(t.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'stretch',
                    padding: '16px',
                    borderRadius: '8px',
                    border: isActive 
                      ? '2px solid var(--mgmt-accent, #3B82F6)' 
                      : '1px solid var(--mgmt-border, #E2E8F0)',
                    background: isActive ? '#F8FAFC' : '#FFFFFF',
                    cursor: 'pointer',
                    gap: '16px',
                    position: 'relative',
                    boxShadow: isActive ? '0 4px 12px rgba(37,99,235,0.08)' : 'none',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.borderColor = '#CBD5E1';
                      e.currentTarget.style.transform = 'translateY(-1px)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.borderColor = 'var(--mgmt-border, #E2E8F0)';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }
                  }}
                >
                  {/* Cột dọc 5 màu sắc */}
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    width: '28px',
                    height: '110px',
                    borderRadius: '6px',
                    overflow: 'hidden',
                    border: '1px solid #CBD5E1',
                    flexShrink: 0,
                    boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.1)'
                  }}>
                    {t.colors.map((c, i) => (
                      <div
                        key={i}
                        style={{
                          flex: 1,
                          backgroundColor: c,
                          width: '100%'
                        }}
                        title={c}
                      />
                    ))}
                  </div>

                  {/* Thông tin Theme */}
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        color: 'var(--mgmt-accent, #2563EB)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}>
                        {t.tag}
                      </span>
                      {isActive && (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          padding: '2px 8px',
                          borderRadius: '12px',
                          fontSize: '10px',
                          fontWeight: 700,
                          background: '#DBEAFE',
                          color: '#1D4ED8'
                        }}>
                          <Check size={11} strokeWidth={3} /> Đang Áp Dụng
                        </span>
                      )}
                    </div>
                    <h4 style={{
                      margin: '0 0 6px 0',
                      fontSize: '13px',
                      fontWeight: 700,
                      color: 'var(--mgmt-navy, #1E293B)',
                      lineHeight: '1.4'
                    }}>
                      {t.name}
                    </h4>
                    <p style={{ margin: 0, fontSize: '11px', color: '#64748B', lineHeight: '1.4' }}>
                      {t.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4. Section 2: Store Information */}
        <div style={{
          background: 'var(--mgmt-card-bg, #FFFFFF)',
          border: '1px solid var(--mgmt-border, #E2E8F0)',
          borderRadius: '8px',
          padding: '24px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
        }}>
          <h3 style={{
            fontSize: '15px',
            fontWeight: 700,
            color: 'var(--mgmt-navy, #1E293B)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            margin: '0 0 16px 0'
          }}>
            <Store size={18} color="var(--mgmt-accent, #3B82F6)" />
            Thông Tin Doanh Nghiệp & Thương Hiệu
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            <Input
              label="Tên thương hiệu doanh nghiệp"
              value={settings.storeName}
              onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
            />
            <Input
              label="Hotline tư vấn đặt hàng"
              value={settings.hotline}
              onChange={(e) => setSettings({ ...settings, hotline: e.target.value })}
            />
            <Input
              label="Email liên hệ quản trị"
              value={settings.email}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
            />
            <Input
              label="Địa chỉ văn phòng / Trụ sở chính"
              value={settings.address}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
            />
          </div>
        </div>

        {/* 5. Section 3: Shipping & Delivery Policy */}
        <div style={{
          background: 'var(--mgmt-card-bg, #FFFFFF)',
          border: '1px solid var(--mgmt-border, #E2E8F0)',
          borderRadius: '8px',
          padding: '24px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
        }}>
          <h3 style={{
            fontSize: '15px',
            fontWeight: 700,
            color: 'var(--mgmt-navy, #1E293B)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            margin: '0 0 16px 0'
          }}>
            <Truck size={18} color="var(--mgmt-accent, #3B82F6)" />
            Chính Sách Giao Hàng & Phí Vận Chuyển
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            <Input
              label="Phí giao hàng tiêu chuẩn (VNĐ)"
              type="number"
              value={settings.deliveryFee}
              onChange={(e) => setSettings({ ...settings, deliveryFee: Number(e.target.value) })}
            />
            <Input
              label="Ngưỡng đơn hàng miễn phí giao hàng (VNĐ)"
              type="number"
              value={settings.freeShippingThreshold}
              onChange={(e) => setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })}
            />
          </div>
        </div>

        {/* 6. Section 4: Banner & Typography Showcase */}
        <div style={{
          background: 'var(--mgmt-card-bg, #FFFFFF)',
          border: '1px solid var(--mgmt-border, #E2E8F0)',
          borderRadius: '8px',
          padding: '24px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
            <h3 style={{
              fontSize: '15px',
              fontWeight: 700,
              color: 'var(--mgmt-navy, #1E293B)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              margin: 0
            }}>
              <Sparkles size={18} color="var(--mgmt-accent, #3B82F6)" />
              Cấu Hình Hero Banner Trang Chủ & Kiểu Chữ (Typography)
            </h3>
            <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>
              Tùy biến phông chữ, tiêu đề gradient, ưu đãi và ảnh banner không viền ngoài
            </span>
          </div>

          {/* Phân mục 1: Lựa chọn Phông Chữ Chủ Đạo */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: 'var(--mgmt-navy, #1E293B)', marginBottom: '10px' }}>
              Kiểu Phông Chữ Hiển Thị Cửa Hàng (Typography Options)
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
              {[
                {
                  id: 'plus-jakarta',
                  name: 'Plus Jakarta Sans',
                  tag: 'Hiện đại & Sang trọng',
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  desc: 'Bộ chữ hình học chuẩn mực, nét thanh thoát hiện đại, đẳng cấp.'
                },
                {
                  id: 'playfair',
                  name: 'Playfair Display',
                  tag: 'Hoàng Gia & Quý Tộc',
                  fontFamily: "'Playfair Display', Georgia, serif",
                  desc: 'Serif cổ điển hoàng gia bậc nhất, đậm dấu ấn Tết truyền thống.'
                },
                {
                  id: 'cormorant',
                  name: 'Cormorant Garamond',
                  tag: 'Tinh Tế & Quý Phái',
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  desc: 'Nét chữ thanh nhã vương giả, hoàn hảo cho rượu vang & yến sào.'
                },
                {
                  id: 'vietnam-pro',
                  name: 'Be Vietnam Pro',
                  tag: 'Chuẩn Mực Việt Hóa',
                  fontFamily: "'Be Vietnam Pro', sans-serif",
                  desc: 'Tối ưu toàn diện tiếng Việt có dấu, rõ nét trên mọi thiết bị.'
                },
                {
                  id: 'montserrat',
                  name: 'Montserrat',
                  tag: 'Uy Tín Doanh Nghiệp',
                  fontFamily: "'Montserrat', sans-serif",
                  desc: 'Hình khối chắc chắn, khỏe khoắn, đẳng cấp quà tặng doanh nghiệp.'
                },
                {
                  id: 'outfit',
                  name: 'Outfit',
                  tag: 'Tối Giản Cao Cấp',
                  fontFamily: "'Outfit', sans-serif",
                  desc: 'Nét chữ tròn trịa hiện đại, phóng khoáng và tối giản sang trọng.'
                }
              ].map((f) => {
                const isSelected = (settings.heroBanner?.fontFamily || 'plus-jakarta') === f.id;
                return (
                  <div
                    key={f.id}
                    onClick={() => setSettings({
                      ...settings,
                      heroBanner: { ...(settings.heroBanner || {}), fontFamily: f.id }
                    })}
                    style={{
                      border: isSelected ? '2px solid var(--mgmt-accent, #2563EB)' : '1px solid var(--mgmt-border, #E2E8F0)',
                      borderRadius: '8px',
                      padding: '14px',
                      cursor: 'pointer',
                      background: isSelected ? '#EFF6FF' : '#FFFFFF',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', color: isSelected ? '#1D4ED8' : '#64748B' }}>
                        {f.tag}
                      </span>
                      {isSelected && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10.5px', fontWeight: 700, color: '#1D4ED8' }}>
                          <Check size={12} strokeWidth={3} /> Đã chọn
                        </span>
                      )}
                    </div>
                    <div style={{ fontFamily: f.fontFamily, fontSize: '16px', fontWeight: 800, color: '#1E293B', marginBottom: '4px' }}>
                      {f.name}
                    </div>
                    <div style={{ fontFamily: f.fontFamily, fontSize: '12px', color: '#731328', fontWeight: 700, marginBottom: '6px' }}>
                      Tuyệt Tác Quà Biếu Trao Trọn Thành Ý
                    </div>
                    <p style={{ margin: 0, fontSize: '11px', color: '#64748B', lineHeight: '1.4' }}>
                      {f.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Phân mục 2: Chi tiết nội dung Banner & Mã ưu đãi */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '16px' }}>
            <Input
              label="Huy hiệu trên đầu Banner"
              value={settings.heroBanner?.badgeText || ''}
              onChange={(e) => setSettings({
                ...settings,
                heroBanner: { ...(settings.heroBanner || {}), badgeText: e.target.value }
              })}
              placeholder="VD: BỘ SƯU TẬP QUÀ BIẾU & QUÀ TẾT 2026"
            />
            <Input
              label="Tiêu đề chính - Dòng 1 (Đỏ rượu vang)"
              value={settings.heroBanner?.headlinePart1 || ''}
              onChange={(e) => setSettings({
                ...settings,
                heroBanner: { ...(settings.heroBanner || {}), headlinePart1: e.target.value }
              })}
              placeholder="VD: Tuyệt Tác Quà Biếu"
            />
            <Input
              label="Tiêu đề chính - Dòng 2 (Gradient Ánh Kim Đồng)"
              value={settings.heroBanner?.headlinePart2 || ''}
              onChange={(e) => setSettings({
                ...settings,
                heroBanner: { ...(settings.heroBanner || {}), headlinePart2: e.target.value }
              })}
              placeholder="VD: Trao Trọn Thành Ý"
            />
            <Input
              label="Mã ưu đãi 1 (Capsule nét đứt)"
              value={settings.heroBanner?.promoCode1 || ''}
              onChange={(e) => setSettings({
                ...settings,
                heroBanner: { ...(settings.heroBanner || {}), promoCode1: e.target.value }
              })}
              placeholder="VD: Mã: TET2026 (Chiết khấu 10% doanh nghiệp)"
            />
            <Input
              label="Mã ưu đãi 2 (Capsule nét đứt)"
              value={settings.heroBanner?.promoCode2 || ''}
              onChange={(e) => setSettings({
                ...settings,
                heroBanner: { ...(settings.heroBanner || {}), promoCode2: e.target.value }
              })}
              placeholder="VD: Mã: FREESHIP (Giao hàng toàn quốc)"
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--mgmt-navy, #1E293B)', marginBottom: '6px' }}>
              Đoạn văn mô tả Banner
            </label>
            <textarea
              rows={3}
              value={settings.heroBanner?.description || ''}
              onChange={(e) => setSettings({
                ...settings,
                heroBanner: { ...(settings.heroBanner || {}), description: e.target.value }
              })}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '6px',
                border: '1px solid var(--mgmt-border, #E2E8F0)',
                fontSize: '13px',
                lineHeight: '1.5',
                fontFamily: 'inherit',
                outline: 'none',
                boxSizing: 'border-box'
              }}
              placeholder="Nhập lời tựa giới thiệu các set quà tặng Tết và tất niên..."
            />
          </div>

          {/* Phân mục 3: Hình ảnh & Huy hiệu sản phẩm nổi bật */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '24px' }}>
            <Input
              label="Đường dẫn ảnh sản phẩm Banner (Image URL)"
              value={settings.heroBanner?.imageUrl || ''}
              onChange={(e) => setSettings({
                ...settings,
                heroBanner: { ...(settings.heroBanner || {}), imageUrl: e.target.value }
              })}
              placeholder="https://images.unsplash.com/..."
            />
            <Input
              label="Tên Set quà hiển thị trên ảnh"
              value={settings.heroBanner?.badgeTitle || ''}
              onChange={(e) => setSettings({
                ...settings,
                heroBanner: { ...(settings.heroBanner || {}), badgeTitle: e.target.value }
              })}
              placeholder="VD: Set Quà Tết Hoàng Gia"
            />
            <Input
              label="Giá niêm yết trên ảnh"
              value={settings.heroBanner?.badgePrice || ''}
              onChange={(e) => setSettings({
                ...settings,
                heroBanner: { ...(settings.heroBanner || {}), badgePrice: e.target.value }
              })}
              placeholder="VD: 1.250.000 ₫"
            />
          </div>

          {/* Phân mục 4: KHUNG XEM TRƯỚC BANNER THỰC TẾ (LIVE PREVIEW) */}
          <div style={{
            background: 'linear-gradient(135deg, #FDEFD6 0%, #FFF5E4 50%, #F8E7C8 100%)',
            borderRadius: '16px',
            padding: '28px',
            border: '1.5px solid #F3DCB7'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', color: '#731328', fontWeight: 800, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              <Eye size={15} /> Khung Xem Trước Trực Quan Trên Cửa Hàng (Live Banner Preview)
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '28px', alignItems: 'center' }}>
              <div>
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 16px',
                  borderRadius: '9999px',
                  background: 'rgba(253, 239, 214, 0.5)',
                  border: '1px solid #C89D52',
                  color: '#580E1E',
                  fontSize: '11px',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.6px',
                  marginBottom: '12px'
                }}>
                  <Sparkles size={13} color="#731328" />
                  <span>{settings.heroBanner?.badgeText || 'BỘ SƯU TẬP QUÀ BIẾU & QUÀ TẾT 2026'}</span>
                </div>

                <h2 style={{
                  fontFamily: settings.heroBanner?.fontFamily === 'playfair' ? "'Playfair Display', Georgia, serif"
                    : settings.heroBanner?.fontFamily === 'cormorant' ? "'Cormorant Garamond', Georgia, serif"
                    : settings.heroBanner?.fontFamily === 'vietnam-pro' ? "'Be Vietnam Pro', sans-serif"
                    : settings.heroBanner?.fontFamily === 'montserrat' ? "'Montserrat', sans-serif"
                    : settings.heroBanner?.fontFamily === 'outfit' ? "'Outfit', sans-serif"
                    : "'Plus Jakarta Sans', sans-serif",
                  fontSize: '32px',
                  fontWeight: 900,
                  lineHeight: 1.18,
                  color: '#580E1E',
                  margin: '0 0 12px 0'
                }}>
                  {settings.heroBanner?.headlinePart1 || 'Tuyệt Tác Quà Biếu'} <br />
                  <span style={{
                    background: 'linear-gradient(90deg, #731328 0%, #A23E15 50%, #C2630A 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    display: 'inline-block'
                  }}>
                    {settings.heroBanner?.headlinePart2 || 'Trao Trọn Thành Ý'}
                  </span>
                </h2>

                <p style={{ fontSize: '13px', color: '#4A2028', lineHeight: 1.6, margin: '0 0 16px 0', maxWidth: '480px' }}>
                  {settings.heroBanner?.description || 'Đa dạng giỏ quà Tết cao cấp, hộp quà tất niên doanh nghiệp, rượu vang nhập khẩu và yến sào Khánh Hòa. Đóng gói hộp gấm sang trọng, xuất hóa đơn VAT và giao quà tận nơi đúng hẹn.'}
                </p>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  {settings.heroBanner?.promoCode1 && (
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: '#FFFFFF',
                      border: '1px dashed #731328',
                      borderRadius: '9999px',
                      padding: '6px 14px',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      color: '#4A1A22'
                    }}>
                      <Tag size={13} color="#731328" />
                      <span>{settings.heroBanner.promoCode1}</span>
                    </div>
                  )}
                  {settings.heroBanner?.promoCode2 && (
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: '#FFFFFF',
                      border: '1px dashed #731328',
                      borderRadius: '9999px',
                      padding: '6px 14px',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      color: '#4A1A22'
                    }}>
                      <Truck size={13} color="#731328" />
                      <span>{settings.heroBanner.promoCode2}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Preview Image - NO WHITE BORDER */}
              <div>
                <div style={{
                  borderRadius: '18px',
                  overflow: 'hidden',
                  border: '1px solid rgba(115, 19, 40, 0.15)',
                  boxShadow: '0 12px 30px -6px rgba(115, 19, 40, 0.22)',
                  position: 'relative',
                  background: 'transparent'
                }}>
                  <img
                    src={settings.heroBanner?.imageUrl || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80'}
                    alt="Banner preview"
                    style={{ width: '100%', height: '220px', objectFit: 'cover', display: 'block' }}
                  />
                  <div style={{
                    position: 'absolute',
                    bottom: '12px',
                    left: '12px',
                    right: '12px',
                    background: 'rgba(115, 19, 40, 0.92)',
                    backdropFilter: 'blur(8px)',
                    color: '#FDEFD6',
                    padding: '8px 14px',
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    border: '1px solid rgba(253, 239, 214, 0.3)',
                    fontSize: '11.5px'
                  }}>
                    <span style={{ fontWeight: 700 }}>{settings.heroBanner?.badgeTitle || 'Set Quà Tết Hoàng Gia'}</span>
                    <span style={{ fontWeight: 800, color: '#FFD166' }}>{settings.heroBanner?.badgePrice || '1.250.000 ₫'}</span>
                  </div>
                </div>
                <div style={{ textAlign: 'center', marginTop: '6px', fontSize: '11px', color: '#8C5963', fontWeight: 600 }}>
                  Ảnh hiển thị liền khối tự nhiên, không viền trắng ngoài
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 7. Save Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '8px' }}>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            icon={Save}
            loading={loading}
          >
            Lưu tất cả cấu hình
          </Button>
        </div>
      </form>
    </div>
  );
};

export default SystemSettings;
