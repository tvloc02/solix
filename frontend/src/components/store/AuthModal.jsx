import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X, Gift, Lock, User, Mail, Phone, MapPin,
  Eye, EyeOff, ShieldAlert, Briefcase, Truck, UserCheck, AlertCircle
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const AuthModal = () => {
  const {
    user,
    login,
    register,
    isAuthModalOpen,
    authModalMode,
    setAuthModalMode,
    closeAuthModal
  } = useAuth();

  const navigate = useNavigate();

  const [isLoginTab, setIsLoginTab] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form states
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [registerName, setRegisterName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerPhone, setRegisterPhone] = useState('');
  const [registerAddress, setRegisterAddress] = useState('');

  // Sync tab with context mode
  useEffect(() => {
    setIsLoginTab(authModalMode !== 'register');
    setError('');
  }, [authModalMode, isAuthModalOpen]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isAuthModalOpen) {
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen || user) return null;

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!loginIdentifier.trim() || !loginPassword.trim()) {
      setError('Vui lòng nhập tài khoản/email và mật khẩu.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const loggedUser = await login(loginIdentifier.trim(), loginPassword);
      closeAuthModal();
      if (loggedUser.role === 'admin') {
        navigate('/admin');
      } else if (loggedUser.role === 'manager') {
        navigate('/manager');
      } else if (loggedUser.role === 'staff') {
        navigate('/staff');
      }
    } catch (err) {
      setError(err.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!registerName.trim() || !registerEmail.trim() || !registerPassword) {
      setError('Vui lòng điền đầy đủ họ tên, email và mật khẩu.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const loggedUser = await register({
        name: registerName.trim(),
        email: registerEmail.trim(),
        password: registerPassword,
        phone: registerPhone.trim(),
        address: registerAddress.trim()
      });
      closeAuthModal();
    } catch (err) {
      setError(err.message || 'Đăng ký thất bại. Email có thể đã được sử dụng.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (identifier, pwd) => {
    setLoginIdentifier(identifier);
    setLoginPassword(pwd);
    setError('');
  };

  return (
    <div className="auth-modal-overlay animate-fadeIn" onClick={(e) => {
      if (e.target === e.currentTarget) closeAuthModal();
    }}>
      <div className="auth-modal-card animate-scaleUp">
        {/* Close Button */}
        <button
          onClick={closeAuthModal}
          className="auth-modal-close-btn"
          title="Đóng popup (ESC)"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="auth-modal-header-block">
          <div className="auth-modal-logo-badge">
            <Gift className="w-6 h-6 text-[#731328]" />
          </div>
          <h2 className="auth-modal-brand-title">SOLIX GIFTS</h2>
          <p className="auth-modal-brand-sub">Quà Tặng Thượng Hạng & Quà Tết Doanh Nghiệp</p>
        </div>

        {/* Tab Switcher */}
        <div className="auth-modal-tab-bar">
          <button
            type="button"
            onClick={() => { setIsLoginTab(true); setAuthModalMode('login'); setError(''); }}
            className={`auth-tab-toggle-btn ${isLoginTab ? 'active' : ''}`}
          >
            Đăng Nhập
          </button>
          <button
            type="button"
            onClick={() => { setIsLoginTab(false); setAuthModalMode('register'); setError(''); }}
            className={`auth-tab-toggle-btn ${!isLoginTab ? 'active' : ''}`}
          >
            Đăng Ký
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="auth-modal-error-alert">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* ============================================================
            TAB 1: ĐĂNG NHẬP
            ============================================================ */}
        {isLoginTab ? (
          <form onSubmit={handleLoginSubmit} className="auth-form-content">
            <div className="auth-input-group">
              <label className="auth-field-label">Tài khoản hoặc Email</label>
              <div className="auth-input-wrapper">
                <User className="auth-input-icon text-[#731328]" />
                <input
                  type="text"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="locvt hoặc email của bạn..."
                  className="auth-text-input"
                  autoFocus
                  required
                />
              </div>
            </div>

            <div className="auth-input-group">
              <label className="auth-field-label">Mật khẩu</label>
              <div className="auth-input-wrapper">
                <Lock className="auth-input-icon text-[#731328]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Nhập mật khẩu..."
                  className="auth-text-input"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="auth-pw-toggle-btn"
                  title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="auth-modal-submit-btn"
            >
              {loading ? 'Đang xác thực...' : 'Đăng Nhập Ngay'}
            </button>

            {/* Quick Demo Accounts */}
            <div className="auth-quick-demo-section">
              <p className="auth-quick-demo-title">
                Tài khoản demo đăng nhập nhanh:
              </p>
              <div className="auth-quick-demo-grid">
                <button
                  type="button"
                  onClick={() => handleQuickFill('locvt', 'Tvloc02@')}
                  className="demo-btn-pill highlight"
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-[#731328]" />
                  <span>Admin: locvt</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickFill('manager@solixfood.vn', '123456')}
                  className="demo-btn-pill"
                >
                  <Briefcase className="w-3.5 h-3.5 text-[#731328]" />
                  <span>Manager</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickFill('staff@solixfood.vn', '123456')}
                  className="demo-btn-pill"
                >
                  <Truck className="w-3.5 h-3.5 text-[#731328]" />
                  <span>Staff</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickFill('khachhang@gmail.com', '123456')}
                  className="demo-btn-pill"
                >
                  <UserCheck className="w-3.5 h-3.5 text-[#731328]" />
                  <span>Customer</span>
                </button>
              </div>
            </div>
          </form>
        ) : (
          /* ============================================================
             TAB 2: ĐĂNG KÝ
             ============================================================ */
          <form onSubmit={handleRegisterSubmit} className="auth-form-content">
            <div className="auth-input-group">
              <label className="auth-field-label">Họ và tên *</label>
              <div className="auth-input-wrapper">
                <User className="auth-input-icon text-[#731328]" />
                <input
                  type="text"
                  value={registerName}
                  onChange={(e) => setRegisterName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Văn An"
                  className="auth-text-input"
                  required
                />
              </div>
            </div>

            <div className="auth-input-group">
              <label className="auth-field-label">Địa chỉ Email *</label>
              <div className="auth-input-wrapper">
                <Mail className="auth-input-icon text-[#731328]" />
                <input
                  type="email"
                  value={registerEmail}
                  onChange={(e) => setRegisterEmail(e.target.value)}
                  placeholder="ban@gmail.com"
                  className="auth-text-input"
                  required
                />
              </div>
            </div>

            <div className="auth-input-group">
              <label className="auth-field-label">Mật khẩu (từ 6 ký tự) *</label>
              <div className="auth-input-wrapper">
                <Lock className="auth-input-icon text-[#731328]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={registerPassword}
                  onChange={(e) => setRegisterPassword(e.target.value)}
                  placeholder="Nhập mật khẩu an toàn..."
                  className="auth-text-input"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="auth-pw-toggle-btn"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="auth-input-group">
              <label className="auth-field-label">Số điện thoại liên hệ</label>
              <div className="auth-input-wrapper">
                <Phone className="auth-input-icon text-[#731328]" />
                <input
                  type="tel"
                  value={registerPhone}
                  onChange={(e) => setRegisterPhone(e.target.value)}
                  placeholder="0901234567"
                  className="auth-text-input"
                />
              </div>
            </div>

            <div className="auth-input-group">
              <label className="auth-field-label">Địa chỉ nhận quà</label>
              <div className="auth-input-wrapper">
                <MapPin className="auth-input-icon text-[#731328]" />
                <input
                  type="text"
                  value={registerAddress}
                  onChange={(e) => setRegisterAddress(e.target.value)}
                  placeholder="Số nhà, tên đường, phường/xã, quận/huyện..."
                  className="auth-text-input"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="auth-modal-submit-btn"
            >
              {loading ? 'Đang tạo tài khoản...' : 'Đăng Ký Tài Khoản'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AuthModal;
