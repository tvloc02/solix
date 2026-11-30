import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  FileText, Layout, Plus, Edit2, Trash2, Check, 
  RotateCw, Save, Eye, EyeOff, Sparkles, Phone, 
  Mail, MapPin, Clock, ShieldCheck, ChevronRight, 
  Sliders, Info, ExternalLink, AlertCircle, CheckCircle2
} from 'lucide-react';
import PageHeader, { PageHeaderButton } from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import Modal from '../../components/common/Modal';
import { reportApi } from '../../api/report.api';

const InformationManagement = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'menu'; // 'menu' | 'footer'

  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  // State cho Modal Sửa/Thêm mục Menu
  const [isMenuModalOpen, setIsMenuModalOpen] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState(null);
  const [menuForm, setMenuForm] = useState({
    title: '',
    slug: '',
    summary: '',
    content: '',
    badge: '',
    isActive: true,
    sortOrder: 1
  });

  const fetchSettingsData = async () => {
    try {
      setLoading(true);
      const res = await reportApi.getSettings();
      setSettings(res.data || {});
    } catch (err) {
      console.error('Error fetching settings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettingsData();
  }, []);

  const handleTabChange = (tab) => {
    setSearchParams({ tab });
  };

  // ==================== CÁC HÀM XỬ LÝ MENU ITEMS ====================
  const handleOpenAddMenuModal = () => {
    setEditingMenuItem(null);
    setMenuForm({
      title: '',
      slug: '',
      summary: '',
      content: '',
      badge: '',
      isActive: true,
      sortOrder: (settings?.menuInfoItems?.length || 0) + 1
    });
    setIsMenuModalOpen(true);
  };

  const handleOpenEditMenuModal = (item, idx) => {
    setEditingMenuItem(idx);
    setMenuForm({
      title: item.title || '',
      slug: item.slug || '',
      summary: item.summary || '',
      content: item.content || '',
      badge: item.badge || '',
      isActive: item.isActive !== false,
      sortOrder: item.sortOrder || idx + 1
    });
    setIsMenuModalOpen(true);
  };

  const handleSaveMenuItem = async () => {
    if (!menuForm.title.trim()) {
      alert('Vui lòng nhập tiêu đề mục thông tin');
      return;
    }

    let slug = menuForm.slug.trim();
    if (!slug) {
      slug = menuForm.title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    }

    const updatedItems = [...(settings?.menuInfoItems || [])];
    const itemData = {
      ...menuForm,
      slug
    };

    if (editingMenuItem !== null) {
      updatedItems[editingMenuItem] = itemData;
    } else {
      updatedItems.push(itemData);
    }

    // Cập nhật lên backend
    setSaving(true);
    try {
      const res = await reportApi.updateSettings({
        ...settings,
        menuInfoItems: updatedItems
      });
      setSettings(res.data);
      setIsMenuModalOpen(false);
      showNotice('Đã lưu mục thông tin menu thành công!');
    } catch (err) {
      alert(err.message || 'Lỗi khi lưu mục thông tin');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMenuStatus = async (idx) => {
    const updatedItems = [...(settings?.menuInfoItems || [])];
    updatedItems[idx].isActive = !updatedItems[idx].isActive;

    setSaving(true);
    try {
      const res = await reportApi.updateSettings({
        ...settings,
        menuInfoItems: updatedItems
      });
      setSettings(res.data);
      showNotice('Đã cập nhật trạng thái hiển thị!');
    } catch (err) {
      alert(err.message || 'Lỗi cập nhật');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMenuItem = async (idx) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa mục thông tin này khỏi menu?')) return;

    const updatedItems = settings.menuInfoItems.filter((_, i) => i !== idx);
    setSaving(true);
    try {
      const res = await reportApi.updateSettings({
        ...settings,
        menuInfoItems: updatedItems
      });
      setSettings(res.data);
      showNotice('Đã xóa mục thông tin khỏi menu!');
    } catch (err) {
      alert(err.message || 'Lỗi xóa mục');
    } finally {
      setSaving(false);
    }
  };

  // ==================== CÁC HÀM XỬ LÝ FOOTER INFO ====================
  const handleFooterChange = (field, value) => {
    setSettings((prev) => ({
      ...prev,
      footerInfo: {
        ...(prev.footerInfo || {}),
        [field]: value
      }
    }));
  };

  const handleContactChange = (field, value) => {
    setSettings((prev) => ({
      ...prev,
      footerInfo: {
        ...(prev.footerInfo || {}),
        contactColumns: {
          ...(prev.footerInfo?.contactColumns || {}),
          [field]: value
        }
      }
    }));
  };

  const handleAddPolicyLink = () => {
    const links = [...(settings?.footerInfo?.policyLinks || [])];
    links.push({ title: 'Chính sách mới', url: '/info/chinh-sach-moi', isActive: true });
    handleFooterChange('policyLinks', links);
  };

  const handleRemovePolicyLink = (index) => {
    const links = settings.footerInfo.policyLinks.filter((_, i) => i !== index);
    handleFooterChange('policyLinks', links);
  };

  const handlePolicyLinkChange = (index, field, value) => {
    const links = [...(settings?.footerInfo?.policyLinks || [])];
    links[index] = { ...links[index], [field]: value };
    handleFooterChange('policyLinks', links);
  };

  const handleAddSupportLink = () => {
    const links = [...(settings?.footerInfo?.supportLinks || [])];
    links.push({ title: 'Hướng dẫn mới', url: '/info/huong-dan-moi', isActive: true });
    handleFooterChange('supportLinks', links);
  };

  const handleRemoveSupportLink = (index) => {
    const links = settings.footerInfo.supportLinks.filter((_, i) => i !== index);
    handleFooterChange('supportLinks', links);
  };

  const handleSupportLinkChange = (index, field, value) => {
    const links = [...(settings?.footerInfo?.supportLinks || [])];
    links[index] = { ...links[index], [field]: value };
    handleFooterChange('supportLinks', links);
  };

  const handleSaveFooter = async () => {
    setSaving(true);
    try {
      const res = await reportApi.updateSettings({
        ...settings,
        footerInfo: settings.footerInfo
      });
      setSettings(res.data);
      showNotice('Đã lưu cấu hình thông tin Footer thành công!');
    } catch (err) {
      alert(err.message || 'Lỗi lưu thông tin footer');
    } finally {
      setSaving(false);
    }
  };

  const showNotice = (msg) => {
    setSaveMessage(msg);
    setTimeout(() => setSaveMessage(''), 3500);
  };

  if (loading) {
    return <Loading text="Đang tải dữ liệu cấu hình thông tin..." />;
  }

  const menuItems = settings?.menuInfoItems || [];
  const footerInfo = settings?.footerInfo || {};
  const contact = footerInfo?.contactColumns || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* 1. Header Bar */}
      <PageHeader
        title="Quản Lý Cấu Hình Thông Tin Hệ Thống"
        icon={Info}
        breadcrumbs={[]}
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <PageHeaderButton
              icon={RotateCw}
              label="Tải lại dữ liệu"
              onClick={fetchSettingsData}
            />
            {currentTab === 'menu' ? (
              <PageHeaderButton
                icon={Plus}
                label="Thêm mục thông tin Menu"
                variant="primary"
                onClick={handleOpenAddMenuModal}
              />
            ) : (
              <PageHeaderButton
                icon={Save}
                label={saving ? "Đang lưu..." : "Lưu cấu hình Footer"}
                variant="primary"
                onClick={handleSaveFooter}
                disabled={saving}
              />
            )}
          </div>
        }
      />

      {/* Thông báo lưu thành công */}
      {saveMessage && (
        <div style={{
          padding: '12px 18px',
          borderRadius: '14px',
          background: '#ECFDF5',
          border: '1.5px solid #A7F3D0',
          color: '#065F46',
          fontSize: '13px',
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          boxShadow: '0 2px 8px rgba(5, 150, 105, 0.1)'
        }}>
          <CheckCircle2 size={18} color="#059669" />
          <span>{saveMessage}</span>
        </div>
      )}

      {/* 2. TAB SWITCHER (MỤC 1: MENU HEADER | MỤC 2: CHÂN TRANG FOOTER) */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        borderBottom: '2px solid var(--mgmt-border, #E2E8F0)',
        paddingBottom: '2px'
      }}>
        <button
          type="button"
          onClick={() => handleTabChange('menu')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '11px 20px',
            borderRadius: '12px 12px 0 0',
            border: 'none',
            borderBottom: currentTab === 'menu' ? '3px solid var(--mgmt-accent, #2563EB)' : '3px solid transparent',
            background: currentTab === 'menu' ? 'var(--mgmt-accent-subtle, #EFF6FF)' : 'transparent',
            color: currentTab === 'menu' ? 'var(--mgmt-accent, #2563EB)' : 'var(--mgmt-text-muted, #64748B)',
            fontSize: '13.5px',
            fontWeight: 800,
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          <FileText size={17} />
          <span>Mục 1: Quản Lý Thông Tin Trên Thanh Menu</span>
          <span style={{
            fontSize: '11px',
            padding: '2px 8px',
            borderRadius: '20px',
            background: currentTab === 'menu' ? 'var(--mgmt-accent, #2563EB)' : '#E2E8F0',
            color: currentTab === 'menu' ? '#FFFFFF' : '#475569',
            fontWeight: 800
          }}>
            {menuItems.length} mục
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('footer')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '11px 20px',
            borderRadius: '12px 12px 0 0',
            border: 'none',
            borderBottom: currentTab === 'footer' ? '3px solid var(--mgmt-accent, #2563EB)' : '3px solid transparent',
            background: currentTab === 'footer' ? 'var(--mgmt-accent-subtle, #EFF6FF)' : 'transparent',
            color: currentTab === 'footer' ? 'var(--mgmt-accent, #2563EB)' : 'var(--mgmt-text-muted, #64748B)',
            fontSize: '13.5px',
            fontWeight: 800,
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          <Layout size={17} />
          <span>Mục 2: Quản Lý Thông Tin Trong Footer</span>
        </button>
      </div>

      {/* =========================================================================
          NỘI DUNG TAB 1: QUẢN LÝ THÔNG TIN TRÊN THANH MENU
          ========================================================================= */}
      {currentTab === 'menu' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Card giới thiệu & Hướng dẫn */}
          <div style={{
            background: 'var(--mgmt-card-bg, #FFFFFF)',
            border: '1px solid var(--mgmt-border, #E2E8F0)',
            borderRadius: '18px',
            padding: '20px 24px',
            boxShadow: 'var(--mgmt-shadow)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sparkles size={18} color="var(--mgmt-accent, #2563EB)" />
                  <span>Danh Sách Các Mục Thông Tin Dropdown Trên Thanh Menu</span>
                </h3>
                <p style={{ fontSize: '12px', color: 'var(--mgmt-text-muted, #64748B)', margin: '4px 0 0 0' }}>
                  Mục "Thông tin" thay thế cho "Đơn của tôi" trên thanh Menu cửa hàng. Khách hàng di chuột hoặc bấm vào sẽ thấy danh sách các mục này.
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenAddMenuModal}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '9px 16px',
                  borderRadius: '12px',
                  background: 'var(--mgmt-accent, #2563EB)',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(37, 99, 235, 0.2)'
                }}
              >
                <Plus size={16} /> Thêm mục mới
              </button>
            </div>
          </div>

          {/* Bảng danh sách mục thông tin */}
          <div style={{
            background: 'var(--mgmt-card-bg, #FFFFFF)',
            border: '1px solid var(--mgmt-border, #E2E8F0)',
            borderRadius: '18px',
            padding: '20px',
            boxShadow: 'var(--mgmt-shadow)'
          }}>
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th style={{ width: '60px', textAlign: 'center' }}>Thứ tự</th>
                    <th>Tiêu đề mục thông tin</th>
                    <th>Đường dẫn (Slug)</th>
                    <th>Tóm tắt ngắn</th>
                    <th>Huy hiệu</th>
                    <th style={{ textAlign: 'center' }}>Trạng thái</th>
                    <th style={{ textAlign: 'right' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {menuItems.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '30px', textAlign: 'center', color: 'var(--mgmt-text-muted, #64748B)' }}>
                        Chưa có mục thông tin nào. Bấm nút "+ Thêm mục mới" để tạo.
                      </td>
                    </tr>
                  ) : (
                    menuItems.map((item, idx) => (
                      <tr key={idx}>
                        <td style={{ textAlign: 'center', fontWeight: 800, color: 'var(--mgmt-text-muted, #64748B)' }}>
                          #{item.sortOrder || idx + 1}
                        </td>
                        <td>
                          <div style={{ fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)', fontSize: '13px' }}>
                            {item.title}
                          </div>
                        </td>
                        <td>
                          <code style={{ fontSize: '11px', padding: '2px 6px', borderRadius: '4px', background: '#F1F5F9', color: 'var(--mgmt-accent, #2563EB)' }}>
                            /info/{item.slug}
                          </code>
                        </td>
                        <td style={{ maxWidth: '280px', color: 'var(--mgmt-text-muted, #64748B)', fontSize: '11.5px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.summary || '—'}
                        </td>
                        <td>
                          {item.badge ? (
                            <span style={{ fontSize: '10.5px', fontWeight: 800, padding: '2px 8px', borderRadius: '999px', background: '#FEF3C7', color: '#B45309', border: '1px solid #FDE68A' }}>
                              {item.badge}
                            </span>
                          ) : (
                            <span style={{ color: '#CBD5E1' }}>—</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => handleToggleMenuStatus(idx)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '3px 10px',
                              borderRadius: '999px',
                              fontSize: '11px',
                              fontWeight: 700,
                              border: item.isActive !== false ? '1px solid #A7F3D0' : '1px solid #CBD5E1',
                              background: item.isActive !== false ? '#ECFDF5' : '#F1F5F9',
                              color: item.isActive !== false ? '#065F46' : '#64748B',
                              cursor: 'pointer'
                            }}
                          >
                            {item.isActive !== false ? (
                              <>
                                <Eye size={12} color="#059669" />
                                <span>Đang hiển thị</span>
                              </>
                            ) : (
                              <>
                                <EyeOff size={12} color="#64748B" />
                                <span>Đang ẩn</span>
                              </>
                            )}
                          </button>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <button
                              type="button"
                              onClick={() => handleOpenEditMenuModal(item, idx)}
                              title="Chỉnh sửa"
                              style={{
                                padding: '6px',
                                borderRadius: '8px',
                                border: '1px solid #CBD5E1',
                                background: '#FFFFFF',
                                color: 'var(--mgmt-accent, #2563EB)',
                                cursor: 'pointer'
                              }}
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMenuItem(idx)}
                              title="Xóa mục này"
                              style={{
                                padding: '6px',
                                borderRadius: '8px',
                                border: '1px solid #FECDD3',
                                background: '#FFF1F2',
                                color: '#BE123C',
                                cursor: 'pointer'
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Hộp xem trước giao diện Dropdown Menu (Live Preview) */}
          <div style={{
            background: '#FFFDF9',
            border: '1.5px solid #F3DCB7',
            borderRadius: '18px',
            padding: '22px 26px',
            boxShadow: '0 4px 16px rgba(115, 19, 40, 0.04)'
          }}>
            <h4 style={{ fontSize: '14px', fontWeight: 800, color: '#731328', margin: '0 0 14px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Eye size={16} color="#731328" />
              <span>Xem Trước (Live Preview) Menu "Thông Tin" Trên Thanh Điều Hướng:</span>
            </h4>

            <div style={{
              background: '#520D1D',
              borderRadius: '14px',
              padding: '16px 20px',
              display: 'inline-flex',
              flexDirection: 'column',
              gap: '12px',
              minWidth: '320px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#FDEFD6', fontWeight: 800, fontSize: '13px', borderBottom: '1px solid rgba(253, 239, 214, 0.2)', paddingBottom: '8px' }}>
                <Info size={15} />
                <span>Mục "Thông Tin" ({menuItems.filter(i => i.isActive !== false).length} mục đang bật)</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {menuItems.filter(i => i.isActive !== false).map((item, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      background: 'rgba(255, 255, 255, 0.08)',
                      color: '#FFF8F0',
                      fontSize: '12px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#FDEFD6' }}></span>
                      <span style={{ fontWeight: 700 }}>{item.title}</span>
                    </div>
                    {item.badge && (
                      <span style={{ fontSize: '10px', background: '#FDEFD6', color: '#731328', fontWeight: 800, padding: '1px 6px', borderRadius: '4px' }}>
                        {item.badge}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          NỘI DUNG TAB 2: QUẢN LÝ THÔNG TIN TRONG FOOTER
          ========================================================================= */}
      {currentTab === 'footer' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          {/* Khối 1: Thông tin thương hiệu & Bản quyền */}
          <div style={{
            background: 'var(--mgmt-card-bg, #FFFFFF)',
            border: '1px solid var(--mgmt-border, #E2E8F0)',
            borderRadius: '18px',
            padding: '22px 26px',
            boxShadow: 'var(--mgmt-shadow)'
          }}>
            <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Layout size={18} color="var(--mgmt-accent, #2563EB)" />
              <span>Cột 1: Thông Tin Thương Hiệu & Bản Quyền Footer</span>
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', display: 'block', marginBottom: '6px' }}>
                  Đoạn mô tả thương hiệu (Brand Summary):
                </label>
                <textarea
                  rows={3}
                  value={footerInfo.brandSummary || ''}
                  onChange={(e) => handleFooterChange('brandSummary', e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1.5px solid var(--mgmt-border, #CBD5E1)', fontSize: '13px', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', display: 'block', marginBottom: '6px' }}>
                  Giấy phép kinh doanh / Số ĐKKD:
                </label>
                <input
                  type="text"
                  value={footerInfo.businessLicense || ''}
                  onChange={(e) => handleFooterChange('businessLicense', e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1.5px solid var(--mgmt-border, #CBD5E1)', fontSize: '13px', outline: 'none' }}
                />
                <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', display: 'block', marginTop: '12px', marginBottom: '6px' }}>
                  Dòng chữ Bản quyền chân trang (Copyright):
                </label>
                <input
                  type="text"
                  value={footerInfo.copyrightText || ''}
                  onChange={(e) => handleFooterChange('copyrightText', e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1.5px solid var(--mgmt-border, #CBD5E1)', fontSize: '13px', outline: 'none' }}
                />
              </div>
            </div>
          </div>

          {/* Khối 2: Thông tin liên hệ & Giờ phục vụ */}
          <div style={{
            background: 'var(--mgmt-card-bg, #FFFFFF)',
            border: '1px solid var(--mgmt-border, #E2E8F0)',
            borderRadius: '18px',
            padding: '22px 26px',
            boxShadow: 'var(--mgmt-shadow)'
          }}>
            <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Phone size={18} color="var(--mgmt-accent, #2563EB)" />
              <span>Cột 2: Thông Tin Liên Hệ & Phục Vụ Đặt Quà</span>
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', display: 'block', marginBottom: '6px' }}>
                  Hotline tư vấn đặt quà 24/7:
                </label>
                <input
                  type="text"
                  value={contact.hotline || ''}
                  onChange={(e) => handleContactChange('hotline', e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1.5px solid var(--mgmt-border, #CBD5E1)', fontSize: '13px', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', display: 'block', marginBottom: '6px' }}>
                  Email tiếp nhận đơn hàng:
                </label>
                <input
                  type="text"
                  value={contact.email || ''}
                  onChange={(e) => handleContactChange('email', e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1.5px solid var(--mgmt-border, #CBD5E1)', fontSize: '13px', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', display: 'block', marginBottom: '6px' }}>
                  Địa chỉ trụ sở / Showroom:
                </label>
                <input
                  type="text"
                  value={contact.address || ''}
                  onChange={(e) => handleContactChange('address', e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1.5px solid var(--mgmt-border, #CBD5E1)', fontSize: '13px', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', display: 'block', marginBottom: '6px' }}>
                  Thời gian phục vụ / Mở cửa:
                </label>
                <input
                  type="text"
                  value={contact.workHours || ''}
                  onChange={(e) => handleContactChange('workHours', e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1.5px solid var(--mgmt-border, #CBD5E1)', fontSize: '13px', outline: 'none' }}
                />
              </div>
            </div>
          </div>

          {/* Khối 3: Cột Chính Sách & Hỗ Trợ Khách Hàng */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
            {/* Cột 3: Danh sách Chính sách */}
            <div style={{
              background: 'var(--mgmt-card-bg, #FFFFFF)',
              border: '1px solid var(--mgmt-border, #E2E8F0)',
              borderRadius: '18px',
              padding: '22px 24px',
              boxShadow: 'var(--mgmt-shadow)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                <h4 style={{ fontSize: '14px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)', margin: 0 }}>
                  Cột 3: Danh Sách Chính Sách Quà Tặng
                </h4>
                <button
                  type="button"
                  onClick={handleAddPolicyLink}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    background: '#EFF6FF',
                    border: '1px solid #BFDBFE',
                    color: '#1D4ED8',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  + Thêm link
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {(footerInfo.policyLinks || []).map((link, i) => (
                  <div key={i} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="text"
                      placeholder="Tiêu đề chính sách"
                      value={link.title || ''}
                      onChange={(e) => handlePolicyLinkChange(i, 'title', e.target.value)}
                      style={{ flex: 1, padding: '8px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '12px' }}
                    />
                    <input
                      type="text"
                      placeholder="/duong-dan"
                      value={link.url || ''}
                      onChange={(e) => handlePolicyLinkChange(i, 'url', e.target.value)}
                      style={{ width: '130px', padding: '8px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '11.5px', fontFamily: 'monospace' }}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemovePolicyLink(i)}
                      style={{ padding: '6px', borderRadius: '8px', border: 'none', background: '#FFF1F2', color: '#BE123C', cursor: 'pointer' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Cột 4: Hỗ trợ khách hàng */}
            <div style={{
              background: 'var(--mgmt-card-bg, #FFFFFF)',
              border: '1px solid var(--mgmt-border, #E2E8F0)',
              borderRadius: '18px',
              padding: '22px 24px',
              boxShadow: 'var(--mgmt-shadow)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                <h4 style={{ fontSize: '14px', fontWeight: 800, color: 'var(--mgmt-text-main, #0F172A)', margin: 0 }}>
                  Cột 4: Hướng Dẫn & Hỗ Trợ Đặt Quà
                </h4>
                <button
                  type="button"
                  onClick={handleAddSupportLink}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    background: '#EFF6FF',
                    border: '1px solid #BFDBFE',
                    color: '#1D4ED8',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  + Thêm link
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {(footerInfo.supportLinks || []).map((link, i) => (
                  <div key={i} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="text"
                      placeholder="Tiêu đề hỗ trợ"
                      value={link.title || ''}
                      onChange={(e) => handleSupportLinkChange(i, 'title', e.target.value)}
                      style={{ flex: 1, padding: '8px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '12px' }}
                    />
                    <input
                      type="text"
                      placeholder="/duong-dan"
                      value={link.url || ''}
                      onChange={(e) => handleSupportLinkChange(i, 'url', e.target.value)}
                      style={{ width: '130px', padding: '8px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '11.5px', fontFamily: 'monospace' }}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveSupportLink(i)}
                      style={{ padding: '6px', borderRadius: '8px', border: 'none', background: '#FFF1F2', color: '#BE123C', cursor: 'pointer' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Nút lưu lớn cuối trang */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '10px' }}>
            <button
              type="button"
              onClick={handleSaveFooter}
              disabled={saving}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 28px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, var(--mgmt-accent, #2563EB) 0%, var(--mgmt-navy, #1E3A8A) 100%)',
                color: '#FFFFFF',
                border: 'none',
                fontSize: '14px',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(37, 99, 235, 0.25)'
              }}
            >
              <Save size={16} />
              <span>{saving ? 'Đang lưu cấu hình...' : 'Lưu Thay Đổi Thông Tin Footer'}</span>
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL THÊM / CHỈNH SỬA MỤC THÔNG TIN MENU
          ========================================================================= */}
      {isMenuModalOpen && (
        <Modal
          isOpen={isMenuModalOpen}
          onClose={() => setIsMenuModalOpen(false)}
          title={editingMenuItem !== null ? "Chỉnh Sửa Mục Thông Tin Menu" : "Thêm Mục Thông Tin Menu Mới"}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '10px 0' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', display: 'block', marginBottom: '5px' }}>
                Tiêu đề mục thông tin *
              </label>
              <input
                type="text"
                placeholder="VD: Về Chúng Tôi (Giới Thiệu Solix Gifts)"
                value={menuForm.title}
                onChange={(e) => setMenuForm({ ...menuForm, title: e.target.value })}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1.5px solid #CBD5E1', fontSize: '13px', outline: 'none' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', display: 'block', marginBottom: '5px' }}>
                  Đường dẫn (Slug - để trống tự tạo)
                </label>
                <input
                  type="text"
                  placeholder="VD: ve-chung-toi"
                  value={menuForm.slug}
                  onChange={(e) => setMenuForm({ ...menuForm, slug: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1.5px solid #CBD5E1', fontSize: '13px', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', display: 'block', marginBottom: '5px' }}>
                  Huy hiệu nổi bật (Badge)
                </label>
                <input
                  type="text"
                  placeholder="VD: Nổi bật, Hỏa tốc 2H, Chiết khấu 25%"
                  value={menuForm.badge}
                  onChange={(e) => setMenuForm({ ...menuForm, badge: e.target.value })}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1.5px solid #CBD5E1', fontSize: '13px', outline: 'none' }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', display: 'block', marginBottom: '5px' }}>
                Đoạn tóm tắt hiển thị nhanh
              </label>
              <input
                type="text"
                placeholder="Tóm tắt 1 câu ngắn gọn về chính sách hoặc nội dung..."
                value={menuForm.summary}
                onChange={(e) => setMenuForm({ ...menuForm, summary: e.target.value })}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1.5px solid #CBD5E1', fontSize: '13px', outline: 'none' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', display: 'block', marginBottom: '5px' }}>
                Nội dung chi tiết (Hiển thị khi khách xem bài viết)
              </label>
              <textarea
                rows={5}
                placeholder="Nhập nội dung thông tin chi tiết đầy đủ..."
                value={menuForm.content}
                onChange={(e) => setMenuForm({ ...menuForm, content: e.target.value })}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1.5px solid #CBD5E1', fontSize: '13px', outline: 'none' }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="checkbox"
                  id="menuIsActive"
                  checked={menuForm.isActive}
                  onChange={(e) => setMenuForm({ ...menuForm, isActive: e.target.checked })}
                  style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                />
                <label htmlFor="menuIsActive" style={{ fontSize: '13px', fontWeight: 700, color: 'var(--mgmt-text-main, #0F172A)', cursor: 'pointer' }}>
                  Hiển thị mục này trên thanh Menu
                </label>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12px', color: 'var(--mgmt-text-muted, #64748B)' }}>Thứ tự:</span>
                <input
                  type="number"
                  min="1"
                  value={menuForm.sortOrder}
                  onChange={(e) => setMenuForm({ ...menuForm, sortOrder: parseInt(e.target.value) || 1 })}
                  style={{ width: '60px', padding: '6px 8px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', textAlign: 'center' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #E2E8F0' }}>
              <button
                type="button"
                onClick={() => setIsMenuModalOpen(false)}
                style={{ padding: '9px 18px', borderRadius: '10px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#475569', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleSaveMenuItem}
                disabled={saving}
                style={{
                  padding: '9px 20px',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'var(--mgmt-accent, #2563EB)',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {saving ? 'Đang lưu...' : 'Lưu mục thông tin'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default InformationManagement;