import React, { useState, useEffect } from 'react';
import { 
  Palette, Sliders, Save, Check, Layout, Store, 
  Truck, ShieldCheck, CheckCircle2, RotateCw, Sparkles,
  Info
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
    bannerHeadline: 'Quà Tặng Doanh Nghiệp Tinh Hoa & Đẳng Cấp 2026',
    bannerSubline: 'Bộ sưu tập giỏ quà tết, yến sào & rượu vang hảo hạng - Giao nhanh toàn quốc',
    themeConfig: {
      managementTheme: 'saas-enterprise',
      sidebarLayout: 'default',
      primaryColor: '#2563EB',
      accentColor: '#3B82F6'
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

        {/* 6. Section 4: Banner & Slogan */}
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
            <Sparkles size={18} color="var(--mgmt-accent, #3B82F6)" />
            Khẩu Hiệu & Tiêu Đề Quảng Bá Trang Chủ
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <Input
              label="Tiêu đề Banner chính"
              value={settings.bannerHeadline}
              onChange={(e) => setSettings({ ...settings, bannerHeadline: e.target.value })}
            />
            <Input
              label="Mô tả phụ Banner"
              value={settings.bannerSubline}
              onChange={(e) => setSettings({ ...settings, bannerSubline: e.target.value })}
            />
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
