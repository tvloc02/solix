import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Palette, LogOut, Store, Check, ChevronRight } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import NotificationBell from './NotificationBell';

const ManagementHeader = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const [themePickerOpen, setThemePickerOpen] = useState(false);
  const menuRef = useRef(null);

  const [currentTheme, setCurrentTheme] = useState(() => localStorage.getItem('solix_mgmt_theme') || 'saas-enterprise');

  const switchTheme = (themeName) => {
    document.body.setAttribute('data-mgmt-theme', themeName);
    localStorage.setItem('solix_mgmt_theme', themeName);
    setCurrentTheme(themeName);
  };

  const themes = [
    {
      id: 'saas-enterprise',
      name: 'Dashboard, Kho, SaaS (Màu Chính)',
      desc: 'Nền trắng · Xám nhạt · Xanh dương · Xanh navy · Đen xanh',
      colors: ['#FFFFFF', '#E2E8F0', '#2563EB', '#1E3A8A', '#0F172A']
    },
    {
      id: 'financial-slate',
      name: 'Quản lý Tài chính, Kho & SP',
      desc: 'Nền trắng · Xám viền · Xám · Xám đậm · Đen than',
      colors: ['#FFFFFF', '#E5E7EB', '#9CA3AF', '#4B5563', '#111827']
    },
    {
      id: 'ocean-sky',
      name: 'Trắng Xanh Biển, Sky & Navy',
      desc: 'Nền trắng · Xanh nhạt · Sky · Xanh biển · Navy',
      colors: ['#FFFFFF', '#BAE6FD', '#38BDF8', '#0284C7', '#0C4A6E']
    },
    {
      id: 'brand-warm',
      name: 'Thương Hiệu, Bán Hàng & Nội Thất',
      desc: 'Nền trắng · Be ấm · Nâu đất · Đỏ vang · Nâu than',
      colors: ['#FFFFFF', '#F5EBE1', '#8C6D62', '#731328', '#2A1016']
    }
  ];

  // Close popup when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setProfileOpen(false);
        setThemePickerOpen(false);
      }
    };
    if (profileOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [profileOpen]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const displayName = (user?.name || 'Vũ Tiến Lộc').replace(/\s*\([^)]*\)/g, '').trim();

  return (
    <header className="mgmt-header">
      {/* Bên trái: CHỈ ĐỂ "Xin chào, [Tên]" - đã xóa vai trò theo yêu cầu */}
      <div className="mgmt-header-greeting">
        Xin chào, <span className="mgmt-user-name">{displayName}</span>
      </div>

      {/* Bên phải: Thông báo và Avatar tròn */}
      <div className="mgmt-header-right">
        {/* 1. Thông báo */}
        <NotificationBell />

        {/* 2. Avatar tròn & Popup menu */}
        <div className="relative" style={{ position: 'relative' }} ref={menuRef}>
          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            className="mgmt-avatar-btn"
            title="Tài khoản & Tùy chọn"
          >
            <img
              src={user?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
              alt={user?.name || 'Avatar'}
              className="mgmt-avatar-img"
            />
          </button>

          {/* Popup Dropdown khi bấm vào Avatar */}
          {profileOpen && (
            <div className="mgmt-profile-dropdown">
              
              {/* Mục 1: Thông tin cơ bản */}
              <div className="mgmt-profile-user-card">
                <img
                  src={user?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                  alt={user?.name}
                  className="mgmt-user-card-avatar"
                />
                <div className="mgmt-user-card-info">
                  <div className="mgmt-user-card-name">
                    {user?.name || 'Vũ Tiến Lộc'}
                  </div>
                  <div className="mgmt-user-card-email">
                    {user?.email || `${user?.username || 'locvt'}@solix.vn`}
                  </div>
                  <div className="mgmt-user-status">
                    <span className="mgmt-status-dot"></span>
                    <span>Đang hoạt động</span>
                  </div>
                </div>
              </div>

              <div className="mgmt-dropdown-divider" />

              {/* Mục 2: Giao diện (Đổi màu & bảng mã) */}
              <div>
                <button
                  type="button"
                  onClick={() => setThemePickerOpen(!themePickerOpen)}
                  className="mgmt-dropdown-item"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div className="mgmt-dropdown-icon-box" style={{ background: '#EFF6FF', color: '#2563EB' }}>
                      <Palette size={16} />
                    </div>
                    <span>Giao diện (Bảng màu)</span>
                  </div>
                  <ChevronRight size={15} style={{ color: '#94A3B8', transform: themePickerOpen ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }} />
                </button>

                {/* Danh sách 4 theme với cột dọc 5 màu sắc */}
                {themePickerOpen && (
                  <div className="mgmt-theme-list">
                    {themes.map((t) => {
                      const active = currentTheme === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => switchTheme(t.id)}
                          className={`mgmt-theme-item ${active ? 'active' : ''}`}
                        >
                          {/* Cột dọc 5 màu */}
                          <div className="palette-vertical-column">
                            {t.colors.map((c, i) => (
                              <div
                                key={i}
                                className="palette-swatch-bar"
                                style={{ backgroundColor: c }}
                                title={c}
                              />
                            ))}
                          </div>

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {t.name}
                            </div>
                            <div style={{ fontSize: '10px', color: '#64748B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {t.desc}
                            </div>
                          </div>

                          {active && (
                            <Check size={14} style={{ color: '#2563EB', flexShrink: 0 }} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mgmt-dropdown-divider" />

              {/* Mục 3: Chuyển đến trang bán hàng */}
              <Link
                to="/"
                onClick={() => setProfileOpen(false)}
                className="mgmt-dropdown-item"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div className="mgmt-dropdown-icon-box" style={{ background: '#F1F5F9', color: '#475569' }}>
                    <Store size={16} />
                  </div>
                  <span>Chuyển đến trang bán hàng</span>
                </div>
              </Link>

              <div className="mgmt-dropdown-divider" />

              {/* Mục 4: Đăng xuất */}
              <button
                type="button"
                onClick={handleLogout}
                className="mgmt-dropdown-item logout"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div className="mgmt-dropdown-icon-box" style={{ background: '#FFE4E6', color: '#E11D48' }}>
                    <LogOut size={16} />
                  </div>
                  <span style={{ fontWeight: 700 }}>Đăng xuất</span>
                </div>
              </button>

            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default ManagementHeader;
