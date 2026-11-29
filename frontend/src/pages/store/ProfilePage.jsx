import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
  User, Phone, MapPin, Lock, Save, Camera, Shield, CheckCircle,
  AlertCircle, Home, Building, Plus, Trash2, Edit3, Eye, EyeOff,
  ShoppingBag, ChevronRight, Award, Sparkles, Star
} from 'lucide-react';

const VIETNAM_PROVINCES = [
  'Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Hải Phòng', 'Cần Thơ',
  'Quảng Ninh', 'Bắc Ninh', 'Hải Dương', 'Nam Định', 'Thái Bình',
  'Thanh Hóa', 'Nghệ An', 'Huế', 'Khánh Hòa', 'Lâm Đồng',
  'Bình Dương', 'Đồng Nai', 'Bà Rịa - Vũng Tàu', 'An Giang', 'Kiên Giang'
];

const DEFAULT_ADDRESSES_SEED = [
  {
    id: 'addr-1',
    label: 'Nhà riêng',
    tag: 'home',
    recipientName: 'Vũ Tiến Lộc',
    phone: '0988888888',
    province: 'Hà Nội',
    district: 'Quận Hoàn Kiếm',
    ward: 'Phường Tràng Tiền',
    streetAddress: 'Số 18 Phố Tràng Tiền',
    note: 'Giao tận cửa nhà, gọi trước 10 phút',
    isDefault: true
  },
  {
    id: 'addr-2',
    label: 'Văn phòng / Công ty',
    tag: 'office',
    recipientName: 'Vũ Tiến Lộc (Admin)',
    phone: '0912345678',
    province: 'Hà Nội',
    district: 'Quận Cầu Giấy',
    ward: 'Phường Dịch Vọng Hậu',
    streetAddress: 'Tòa nhà Solix Tower, Duy Tân',
    note: 'Giao trong giờ hành chính thứ 2 - thứ 6',
    isDefault: false
  }
];

const ProfilePage = () => {
  const { user, updateProfile } = useAuth();
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'addresses' | 'security'
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: '' });

  // Tab 1: Profile Form
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    gender: 'Nam',
    birthday: '1995-10-15',
    avatar: user?.avatar || ''
  });

  // Tab 2: Address Book State
  const [addressList, setAddressList] = useState(() => {
    try {
      const saved = localStorage.getItem('solix_saved_addresses');
      if (saved) return JSON.parse(saved);
      // Nếu chưa có, lấy từ user.address hoặc seed mẫu
      if (user?.address) {
        return [
          {
            id: 'addr-user',
            label: 'Địa chỉ mặc định',
            tag: 'home',
            recipientName: user.name || 'Người nhận',
            phone: user.phone || '0988888888',
            province: 'Hà Nội',
            district: '',
            ward: '',
            streetAddress: user.address,
            note: '',
            isDefault: true
          }
        ];
      }
      return DEFAULT_ADDRESSES_SEED;
    } catch {
      return DEFAULT_ADDRESSES_SEED;
    }
  });

  // Modal / Form Thêm hoặc Sửa địa chỉ
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressForm, setAddressForm] = useState({
    label: 'Nhà riêng',
    tag: 'home',
    recipientName: '',
    phone: '',
    province: 'Hà Nội',
    district: '',
    ward: '',
    streetAddress: '',
    note: '',
    isDefault: false
  });

  // Tab 3: Security / Password Form
  const [securityForm, setSecurityForm] = useState({
    password: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showPasswords, setShowPasswords] = useState(false);

  // Lưu danh sách địa chỉ vào localStorage mỗi khi thay đổi
  useEffect(() => {
    try {
      localStorage.setItem('solix_saved_addresses', JSON.stringify(addressList));
    } catch (e) {
      console.error('Failed to save addresses to localStorage', e);
    }
  }, [addressList]);

  // Cập nhật profileForm khi user tải xong
  useEffect(() => {
    if (user) {
      setProfileForm(prev => ({
        ...prev,
        name: user.name || '',
        phone: user.phone || '',
        email: user.email || '',
        avatar: user.avatar || ''
      }));
    }
  }, [user]);

  // Xử lý chọn ảnh đại diện từ máy tính
  const handleAvatarFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMsg({ text: 'Vui lòng chọn file hình ảnh hợp lệ (PNG, JPG, WebP)', type: 'error' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result;
      setProfileForm(prev => ({ ...prev, avatar: base64 }));
      setMsg({ text: 'Đã tải ảnh đại diện từ máy tính. Hãy bấm "Lưu thay đổi" để áp dụng.', type: 'info' });
    };
    reader.readAsDataURL(file);
  };

  // Lưu thông tin cá nhân (Tab 1)
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg({ text: '', type: '' });
    try {
      await updateProfile({
        name: profileForm.name,
        phone: profileForm.phone,
        avatar: profileForm.avatar
      });
      setMsg({ text: 'Cập nhật thông tin cá nhân thành công!', type: 'success' });
    } catch (err) {
      setMsg({ text: err.response?.data?.message || err.message || 'Cập nhật thất bại', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Mở modal thêm địa chỉ mới
  const handleOpenAddAddress = () => {
    setEditingAddressId(null);
    setAddressForm({
      label: 'Nhà riêng',
      tag: 'home',
      recipientName: user?.name || '',
      phone: user?.phone || '',
      province: 'Hà Nội',
      district: '',
      ward: '',
      streetAddress: '',
      note: '',
      isDefault: addressList.length === 0
    });
    setShowAddressModal(true);
  };

  // Mở modal sửa địa chỉ
  const handleOpenEditAddress = (addr) => {
    setEditingAddressId(addr.id);
    setAddressForm({
      label: addr.label || 'Nhà riêng',
      tag: addr.tag || 'home',
      recipientName: addr.recipientName || '',
      phone: addr.phone || '',
      province: addr.province || 'Hà Nội',
      district: addr.district || '',
      ward: addr.ward || '',
      streetAddress: addr.streetAddress || '',
      note: addr.note || '',
      isDefault: !!addr.isDefault
    });
    setShowAddressModal(true);
  };

  // Xóa một địa chỉ
  const handleDeleteAddress = (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa địa chỉ nhận hàng này?')) {
      const next = addressList.filter(a => a.id !== id);
      // Nếu xóa địa chỉ mặc định mà vẫn còn địa chỉ khác, gán phần tử đầu làm mặc định
      if (next.length > 0 && !next.some(a => a.isDefault)) {
        next[0].isDefault = true;
      }
      setAddressList(next);
      setMsg({ text: 'Đã xóa địa chỉ thành công', type: 'success' });
    }
  };

  // Đặt làm địa chỉ mặc định
  const handleSetDefaultAddress = async (id) => {
    const updated = addressList.map(a => ({
      ...a,
      isDefault: a.id === id
    }));
    setAddressList(updated);

    const defaultAddr = updated.find(a => a.id === id);
    if (defaultAddr) {
      const fullStr = [
        defaultAddr.streetAddress,
        defaultAddr.ward,
        defaultAddr.district,
        defaultAddr.province
      ].filter(Boolean).join(', ');

      try {
        await updateProfile({ address: fullStr });
        setMsg({ text: `Đã đặt "${defaultAddr.label}" làm địa chỉ giao hàng mặc định`, type: 'success' });
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Lưu form Thêm / Sửa địa chỉ
  const handleSaveAddressForm = async (e) => {
    e.preventDefault();
    if (!addressForm.recipientName.trim() || !addressForm.phone.trim() || !addressForm.streetAddress.trim()) {
      alert('Vui lòng điền đầy đủ tên người nhận, số điện thoại và số nhà / tên đường.');
      return;
    }

    let updatedList = [...addressList];

    if (editingAddressId) {
      // Sửa
      updatedList = updatedList.map(a => {
        if (a.id === editingAddressId) {
          return {
            ...a,
            ...addressForm,
            isDefault: addressForm.isDefault || a.isDefault
          };
        }
        return addressForm.isDefault ? { ...a, isDefault: false } : a;
      });
    } else {
      // Thêm mới
      const newAddr = {
        id: `addr-${Date.now()}`,
        ...addressForm
      };
      if (addressForm.isDefault) {
        updatedList = updatedList.map(a => ({ ...a, isDefault: false }));
      }
      updatedList.push(newAddr);
    }

    setAddressList(updatedList);
    setShowAddressModal(false);

    // Đồng bộ với user.address nếu được chọn làm mặc định
    if (addressForm.isDefault) {
      const fullStr = [
        addressForm.streetAddress,
        addressForm.ward,
        addressForm.district,
        addressForm.province
      ].filter(Boolean).join(', ');
      try {
        await updateProfile({ address: fullStr });
      } catch (err) {
        console.error(err);
      }
    }

    setMsg({
      text: editingAddressId ? 'Đã cập nhật thông tin địa chỉ!' : 'Đã thêm địa chỉ nhận hàng mới!',
      type: 'success'
    });
  };

  // Đổi mật khẩu (Tab 3)
  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (!securityForm.password || !securityForm.newPassword) {
      setMsg({ text: 'Vui lòng nhập mật khẩu hiện tại và mật khẩu mới', type: 'error' });
      return;
    }
    if (securityForm.newPassword.length < 6) {
      setMsg({ text: 'Mật khẩu mới phải có tối thiểu 6 ký tự', type: 'error' });
      return;
    }
    if (securityForm.newPassword !== securityForm.confirmPassword) {
      setMsg({ text: 'Mật khẩu xác nhận không khớp', type: 'error' });
      return;
    }

    setLoading(true);
    setMsg({ text: '', type: '' });
    try {
      await updateProfile({
        password: securityForm.password,
        newPassword: securityForm.newPassword
      });
      setSecurityForm({ password: '', newPassword: '', confirmPassword: '' });
      setMsg({ text: 'Đổi mật khẩu thành công! Hãy ghi nhớ mật khẩu mới của bạn.', type: 'success' });
    } catch (err) {
      setMsg({ text: err.response?.data?.message || err.message || 'Đổi mật khẩu thất bại, kiểm tra lại mật khẩu cũ', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="store-container-inner py-8">
      {/* Breadcrumb */}
      <div className="solix-breadcrumb">
        <Link to="/">Trang chủ</Link>
        <ChevronRight size={14} />
        <span>Tài khoản của tôi</span>
      </div>

      {/* Profile Luxury Header Card */}
      <div className="solix-card" style={{
        background: 'linear-gradient(135deg, #731328 0%, #8C1A33 60%, #580E1E 100%)',
        color: '#FDEFD6',
        padding: '30px',
        marginBottom: '28px',
        border: '1.5px solid #F3DCB7',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Decorative background watermark */}
        <div style={{
          position: 'absolute',
          right: '-20px',
          bottom: '-30px',
          opacity: 0.08,
          fontSize: '180px',
          fontWeight: 900,
          fontFamily: 'var(--font-display)',
          pointerEvents: 'none'
        }}>
          SOLIX
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap', position: 'relative', zIndex: 2 }}>
          {/* Avatar with Camera button */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <img
              src={profileForm.avatar || user?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'}
              alt={user?.name || 'Avatar'}
              style={{
                width: '92px',
                height: '92px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '3px solid #FDEFD6',
                boxShadow: '0 6px 20px rgba(0,0,0,0.3)',
                background: '#FFF'
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              style={{
                position: 'absolute',
                bottom: '2px',
                right: '2px',
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                background: '#FDEFD6',
                color: '#731328',
                border: '2px solid #731328',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
              }}
              title="Tải ảnh mới từ máy tính"
            >
              <Camera size={15} />
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleAvatarFileSelect}
              accept="image/*"
              style={{ display: 'none' }}
            />
          </div>

          {/* User Bio Details */}
          <div style={{ flex: 1, minWidth: '220px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' }}>
              <h1 style={{ fontSize: '24px', fontWeight: 900, fontFamily: 'var(--font-display)', margin: 0, color: '#FFFFFF' }}>
                {user?.name || 'Khách Hàng Thượng Hạng'}
              </h1>
              <span style={{
                background: '#FDEFD6',
                color: '#731328',
                fontSize: '11px',
                fontWeight: 900,
                textTransform: 'uppercase',
                padding: '3px 10px',
                borderRadius: '12px',
                letterSpacing: '0.5px'
              }}>
                {user?.role === 'admin' ? 'Quản Trị Viên (Admin)' : user?.role === 'manager' ? 'Quản Lý Cửa Hàng' : 'Thành Viên VIP'}
              </span>
            </div>

            <p style={{ fontSize: '13px', opacity: 0.9, margin: '0 0 12px', color: '#FDEFD6' }}>
              {user?.email || 'locvt@solixgifts.vn'} • Đã tham gia từ tháng 11/2026
            </p>

            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '12.5px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.12)', padding: '5px 12px', borderRadius: '10px' }}>
                <Star size={14} style={{ color: '#FDE68A' }} />
                <span>Hạng thành viên: <strong>VIP Gold</strong></span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.12)', padding: '5px 12px', borderRadius: '10px' }}>
                <MapPin size={14} style={{ color: '#FDE68A' }} />
                <span>Sổ địa chỉ: <strong>{addressList.length} địa chỉ</strong></span>
              </div>
            </div>
          </div>

          {/* Quick link button to Orders */}
          <div>
            <Link
              to="/orders/history"
              className="solix-btn-secondary"
              style={{ background: '#FDEFD6', color: '#731328', fontWeight: 800, padding: '10px 18px' }}
            >
              <ShoppingBag size={16} /> Xem Đơn Hàng Của Tôi
            </Link>
          </div>
        </div>
      </div>

      {/* System message feedback */}
      {msg.text && (
        <div style={{
          background: msg.type === 'success' ? '#F0FDF4' : msg.type === 'info' ? '#EFF6FF' : '#FFF1F2',
          border: `1.5px solid ${msg.type === 'success' ? '#86EFAC' : msg.type === 'info' ? '#93C5FD' : '#FECDD3'}`,
          color: msg.type === 'success' ? '#15803D' : msg.type === 'info' ? '#1E40AF' : '#BE123C',
          borderRadius: '14px',
          padding: '12px 18px',
          fontSize: '13px',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '20px'
        }}>
          {msg.type === 'success' ? <CheckCircle size={18} /> : msg.type === 'info' ? <Sparkles size={18} /> : <AlertCircle size={18} />}
          <span>{msg.text}</span>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="solix-profile-tabs">
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`solix-tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
        >
          <User size={16} /> Thông Tin Cá Nhân
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('addresses')}
          className={`solix-tab-btn ${activeTab === 'addresses' ? 'active' : ''}`}
        >
          <MapPin size={16} /> Sổ Địa Chỉ Nhận Hàng ({addressList.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('security')}
          className={`solix-tab-btn ${activeTab === 'security' ? 'active' : ''}`}
        >
          <Lock size={16} /> Bảo Mật & Mật Khẩu
        </button>
      </div>

      {/* TAB 1: THÔNG TIN CÁ NHÂN */}
      {activeTab === 'profile' && (
        <div className="solix-card max-w-3xl">
          <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#731328', margin: '0 0 16px', fontFamily: 'var(--font-display)', borderBottom: '1px solid #F3DCB7', paddingBottom: '10px' }}>
            Hồ Sơ Tài Khoản Của Bạn
          </h3>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="solix-field-group">
                <label className="solix-label">
                  <User size={13} /> Họ và tên của bạn *
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  placeholder="Nhập họ và tên..."
                  className="solix-input"
                />
              </div>

              <div className="solix-field-group">
                <label className="solix-label">
                  <Phone size={13} /> Số điện thoại liên hệ *
                </label>
                <input
                  type="tel"
                  required
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  placeholder="Ví dụ: 0988 888 888"
                  className="solix-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="solix-field-group">
                <label className="solix-label">
                  Email đăng nhập (Không thể thay đổi)
                </label>
                <input
                  type="email"
                  disabled
                  value={profileForm.email}
                  className="solix-input"
                  style={{ background: '#F8F3EA', color: '#6B4E54' }}
                />
              </div>

              <div className="solix-field-group">
                <label className="solix-label">
                  Vai trò trên hệ thống
                </label>
                <input
                  type="text"
                  disabled
                  value={user?.role === 'admin' ? 'Quản trị viên (Toàn quyền quản lý)' : 'Khách hàng thành viên'}
                  className="solix-input"
                  style={{ background: '#F8F3EA', color: '#6B4E54', fontWeight: 700 }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="solix-field-group">
                <label className="solix-label">Giới tính</label>
                <select
                  value={profileForm.gender}
                  onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                  className="solix-select"
                >
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                  <option value="Khác">Khác</option>
                </select>
              </div>

              <div className="solix-field-group">
                <label className="solix-label">Ngày sinh (Nhận quà tri ân sinh nhật)</label>
                <input
                  type="date"
                  value={profileForm.birthday}
                  onChange={(e) => setProfileForm({ ...profileForm, birthday: e.target.value })}
                  className="solix-input"
                />
              </div>
            </div>

            <div style={{ paddingTop: '10px' }}>
              <button
                type="submit"
                disabled={loading}
                className="solix-btn-primary"
                style={{ padding: '13px 28px' }}
              >
                <Save size={16} /> {loading ? 'Đang lưu...' : 'Lưu Thay Đổi Thông Tin'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: SỔ ĐỊA CHỈ NHẬN HÀNG */}
      {activeTab === 'addresses' && (
        <div className="max-w-4xl space-y-6">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h3 style={{ fontSize: '19px', fontWeight: 900, color: '#731328', margin: '0 0 4px', fontFamily: 'var(--font-display)' }}>
                Sổ Địa Chỉ Giao Nhận Quà Tặng
              </h3>
              <p style={{ fontSize: '13px', color: '#6B4E54', margin: 0 }}>
                Quản lý nhiều địa chỉ nhà riêng, biệt thự, công ty để đặt quà Tết gửi trao đối tác và người thân nhanh chóng.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenAddAddress}
              className="solix-btn-primary"
              style={{ padding: '10px 20px', fontSize: '13px' }}
            >
              <Plus size={16} /> Thêm Địa Chỉ Mới
            </button>
          </div>

          {/* Grid các địa chỉ đã lưu */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {addressList.map((addr) => (
              <div
                key={addr.id}
                className="solix-card"
                style={{
                  position: 'relative',
                  border: addr.isDefault ? '2px solid #731328' : '1px solid #F3DCB7',
                  background: addr.isDefault ? '#FFFDF8' : '#FFFFFF',
                  padding: '20px'
                }}
              >
                {/* Header card */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {addr.tag === 'home' ? <Home size={16} style={{ color: '#731328' }} /> : <Building size={16} style={{ color: '#731328' }} />}
                    <strong style={{ fontSize: '14.5px', color: '#2A1016' }}>{addr.label || 'Địa chỉ nhận'}</strong>
                  </div>

                  {addr.isDefault && (
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      background: '#FDEFD6',
                      color: '#731328',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      border: '1px solid #E8D2B4'
                    }}>
                      ★ Mặc Định
                    </span>
                  )}
                </div>

                {/* Recipient info */}
                <div style={{ fontSize: '13.5px', color: '#2A1016', marginBottom: '6px' }}>
                  <strong>{addr.recipientName}</strong> • <span style={{ color: '#731328', fontWeight: 600 }}>{addr.phone}</span>
                </div>

                {/* Full address */}
                <div style={{ fontSize: '13px', color: '#6B4E54', lineHeight: 1.5, marginBottom: '8px' }}>
                  {[addr.streetAddress, addr.ward, addr.district, addr.province].filter(Boolean).join(', ')}
                </div>

                {addr.note && (
                  <div style={{ fontSize: '11.5px', color: '#8C5963', fontStyle: 'italic', marginBottom: '14px', background: '#FFF9ED', padding: '6px 10px', borderRadius: '8px' }}>
                    Ghi chú: {addr.note}
                  </div>
                )}

                {/* Actions */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #F3DCB7', paddingTop: '12px', marginTop: '12px' }}>
                  {!addr.isDefault ? (
                    <button
                      type="button"
                      onClick={() => handleSetDefaultAddress(addr.id)}
                      style={{ background: 'none', border: 'none', color: '#731328', fontSize: '12px', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                    >
                      Đặt làm mặc định
                    </button>
                  ) : (
                    <span style={{ fontSize: '12px', color: '#15803D', fontWeight: 700 }}>✓ Địa chỉ ưu tiên</span>
                  )}

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => handleOpenEditAddress(addr)}
                      style={{ background: 'none', border: 'none', color: '#0284C7', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 600 }}
                    >
                      <Edit3 size={14} /> Sửa
                    </button>
                    {addressList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr.id)}
                        style={{ background: 'none', border: 'none', color: '#BE123C', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 600 }}
                      >
                        <Trash2 size={14} /> Xóa
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* MODAL THÊM / SỬA ĐỊA CHỈ */}
          {showAddressModal && (
            <div style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(42, 16, 22, 0.55)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              padding: '20px'
            }}>
              <div className="solix-card" style={{ maxWidth: '640px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', borderBottom: '1px solid #F3DCB7', paddingBottom: '12px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#731328', margin: 0 }}>
                    {editingAddressId ? 'Cập Nhật Địa Chỉ Nhận Hàng' : 'Thêm Địa Chỉ Nhận Hàng Mới'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddressModal(false)}
                    style={{ background: 'none', border: 'none', fontSize: '18px', color: '#8C5963', cursor: 'pointer' }}
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={handleSaveAddressForm} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="solix-field-group">
                      <label className="solix-label">Tên người nhận hàng *</label>
                      <input
                        type="text"
                        required
                        placeholder="VD: Vũ Tiến Lộc"
                        value={addressForm.recipientName}
                        onChange={(e) => setAddressForm({ ...addressForm, recipientName: e.target.value })}
                        className="solix-input"
                      />
                    </div>

                    <div className="solix-field-group">
                      <label className="solix-label">Số điện thoại liên hệ *</label>
                      <input
                        type="tel"
                        required
                        placeholder="VD: 0988 888 888"
                        value={addressForm.phone}
                        onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                        className="solix-input"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="solix-field-group">
                      <label className="solix-label">Tên nhãn địa chỉ (Gợi nhớ)</label>
                      <input
                        type="text"
                        placeholder="VD: Nhà riêng, Biệt thự Ba Vì, Công ty..."
                        value={addressForm.label}
                        onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
                        className="solix-input"
                      />
                    </div>

                    <div className="solix-field-group">
                      <label className="solix-label">Loại địa điểm</label>
                      <select
                        value={addressForm.tag}
                        onChange={(e) => setAddressForm({ ...addressForm, tag: e.target.value })}
                        className="solix-select"
                      >
                        <option value="home">Nhà riêng / Căn hộ</option>
                        <option value="office">Văn phòng / Công ty</option>
                        <option value="other">Khác</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="solix-field-group">
                      <label className="solix-label">Tỉnh / Thành phố *</label>
                      <select
                        value={addressForm.province}
                        onChange={(e) => setAddressForm({ ...addressForm, province: e.target.value })}
                        className="solix-select"
                      >
                        {VIETNAM_PROVINCES.map((prov) => (
                          <option key={prov} value={prov}>{prov}</option>
                        ))}
                      </select>
                    </div>

                    <div className="solix-field-group">
                      <label className="solix-label">Quận / Huyện</label>
                      <input
                        type="text"
                        placeholder="VD: Quận Hoàn Kiếm"
                        value={addressForm.district}
                        onChange={(e) => setAddressForm({ ...addressForm, district: e.target.value })}
                        className="solix-input"
                      />
                    </div>

                    <div className="solix-field-group">
                      <label className="solix-label">Phường / Xã</label>
                      <input
                        type="text"
                        placeholder="VD: Phường Tràng Tiền"
                        value={addressForm.ward}
                        onChange={(e) => setAddressForm({ ...addressForm, ward: e.target.value })}
                        className="solix-input"
                      />
                    </div>
                  </div>

                  <div className="solix-field-group">
                    <label className="solix-label">Số nhà, ngõ/ngách, tên đường chi tiết *</label>
                    <input
                      type="text"
                      required
                      placeholder="VD: Số 18 Phố Tràng Tiền, Tòa nhà Indochina"
                      value={addressForm.streetAddress}
                      onChange={(e) => setAddressForm({ ...addressForm, streetAddress: e.target.value })}
                      className="solix-input"
                    />
                  </div>

                  <div className="solix-field-group">
                    <label className="solix-label">Ghi chú giao hàng</label>
                    <input
                      type="text"
                      placeholder="VD: Bấm chuông tầng 2, gửi bảo vệ nếu vắng mặt"
                      value={addressForm.note}
                      onChange={(e) => setAddressForm({ ...addressForm, note: e.target.value })}
                      className="solix-input"
                    />
                  </div>

                  <div style={{ paddingTop: '6px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600, color: '#731328', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={addressForm.isDefault}
                        onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                        style={{ width: '16px', height: '16px', accentColor: '#731328' }}
                      />
                      Đặt làm địa chỉ nhận quà tặng mặc định
                    </label>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '14px', borderTop: '1px solid #F3DCB7' }}>
                    <button
                      type="button"
                      onClick={() => setShowAddressModal(false)}
                      className="solix-btn-outline"
                      style={{ padding: '9px 18px', fontSize: '13px' }}
                    >
                      Hủy bỏ
                    </button>
                    <button
                      type="submit"
                      className="solix-btn-primary"
                      style={{ padding: '9px 22px', fontSize: '13px' }}
                    >
                      Lưu Địa Chỉ
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: BẢO MẬT & MẬT KHẨU */}
      {activeTab === 'security' && (
        <div className="solix-card max-w-2xl">
          <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#731328', margin: '0 0 16px', fontFamily: 'var(--font-display)', borderBottom: '1px solid #F3DCB7', paddingBottom: '10px' }}>
            Đổi Mật Khẩu Đăng Nhập
          </h3>

          <p style={{ fontSize: '13px', color: '#6B4E54', marginBottom: '20px' }}>
            Để bảo vệ thông tin tài khoản và đơn hàng của bạn, vui lòng không chia sẻ mật khẩu cho người khác.
          </p>

          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div className="solix-field-group">
              <label className="solix-label">Mật khẩu hiện tại *</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  placeholder="Nhập mật khẩu bạn đang dùng..."
                  value={securityForm.password}
                  onChange={(e) => setSecurityForm({ ...securityForm, password: e.target.value })}
                  className="solix-input"
                  style={{ paddingRight: '40px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords(!showPasswords)}
                  style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#8C5963', cursor: 'pointer' }}
                >
                  {showPasswords ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="solix-field-group">
              <label className="solix-label">Mật khẩu mới (Tối thiểu 6 ký tự) *</label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                placeholder="Nhập mật khẩu mới..."
                value={securityForm.newPassword}
                onChange={(e) => setSecurityForm({ ...securityForm, newPassword: e.target.value })}
                className="solix-input"
              />
            </div>

            <div className="solix-field-group">
              <label className="solix-label">Xác nhận mật khẩu mới *</label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                placeholder="Nhập lại mật khẩu mới..."
                value={securityForm.confirmPassword}
                onChange={(e) => setSecurityForm({ ...securityForm, confirmPassword: e.target.value })}
                className="solix-input"
              />
            </div>

            <div style={{ paddingTop: '10px' }}>
              <button
                type="submit"
                disabled={loading}
                className="solix-btn-primary"
                style={{ padding: '13px 28px' }}
              >
                <Lock size={16} /> {loading ? 'Đang cập nhật...' : 'Cập Nhật Mật Khẩu Mới'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
