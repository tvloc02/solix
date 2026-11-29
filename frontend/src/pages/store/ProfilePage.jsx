import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
  User, Phone, MapPin, Lock, Save, Camera, CheckCircle,
  AlertCircle, Home, Building, Plus, Trash2, Edit3, Eye, EyeOff,
  ShoppingBag, ChevronRight, Star, Sparkles, X, Check
} from 'lucide-react';
import {
  PROVINCE_NAMES,
  getDistrictsByProvince,
  getWardsByDistrict
} from '../../utils/vietnamLocations';

const ProfilePage = () => {
  const { user, updateProfile } = useAuth();
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'addresses' | 'security'
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: '' });

  // Tab 1: Profile Form (Thông tin cá nhân - 6 trường chia 3 hàng, mỗi bên 3 cái)
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    role: user?.role === 'admin' ? 'Quản trị viên (Admin)' : 'Khách hàng thành viên',
    gender: 'Nam',
    birthday: '1995-10-15',
    avatar: user?.avatar || ''
  });

  // Tab 2: Address Book State (Lưu trong MongoDB CSDL)
  const [addressList, setAddressList] = useState([]);

  // Popup Modal xem / sửa / thêm địa chỉ
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null); // null nếu đang thêm mới
  const [addressForm, setAddressForm] = useState({
    label: 'Nhà riêng',
    tag: 'home',
    recipientName: '',
    phone: '',
    province: 'Hà Nội',
    district: 'Quận Hoàn Kiếm',
    ward: 'Phường Tràng Tiền',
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

  // Khởi tạo thông tin từ user (CSDL MongoDB)
  useEffect(() => {
    if (user) {
      setProfileForm(prev => ({
        ...prev,
        name: user.name || '',
        phone: user.phone || '',
        email: user.email || '',
        role: user.role === 'admin' ? 'Quản trị viên (Admin)' : 'Khách hàng thành viên',
        avatar: user.avatar || ''
      }));

      let list = [];
      if (user.addresses && user.addresses.length > 0) {
        list = user.addresses;
      } else if (user.address) {
        list = [
          {
            _id: 'default-1',
            label: 'Nhà riêng',
            tag: 'home',
            recipientName: user.name || 'Người nhận',
            phone: user.phone || '0988888888',
            province: 'Hà Nội',
            district: 'Quận Hoàn Kiếm',
            ward: 'Phường Tràng Tiền',
            streetAddress: user.address,
            note: '',
            isDefault: true
          }
        ];
      } else {
        list = [
          {
            _id: 'seed-1',
            label: 'Nhà riêng',
            tag: 'home',
            recipientName: user.name || 'Vũ Tiến Lộc',
            phone: user.phone || '0988888888',
            province: 'Hà Nội',
            district: 'Quận Hoàn Kiếm',
            ward: 'Phường Tràng Tiền',
            streetAddress: 'Số 18 Phố Tràng Tiền',
            note: 'Giao tận cửa nhà, gọi trước 10 phút',
            isDefault: true
          }
        ];
      }

      setAddressList(list);
    }
  }, [user]);

  // Mở popup để Thêm Địa Chỉ Mới
  const handleOpenAddNewAddress = () => {
    setEditingAddressId(null);
    const prov = 'Hà Nội';
    const districts = getDistrictsByProvince(prov);
    const dist = districts[0] || 'Quận Hoàn Kiếm';
    const wards = getWardsByDistrict(prov, dist);

    setAddressForm({
      label: 'Nhà riêng',
      tag: 'home',
      recipientName: user?.name || '',
      phone: user?.phone || '',
      province: prov,
      district: dist,
      ward: wards[0] || '',
      streetAddress: '',
      note: '',
      isDefault: addressList.length === 0
    });
    setShowAddressModal(true);
  };

  // Mở popup để Xem / Sửa Địa Chỉ hiện có
  const handleOpenEditAddress = (addr) => {
    const targetId = addr._id || addr.id;
    setEditingAddressId(targetId);

    const prov = addr.province || 'Hà Nội';
    const districts = getDistrictsByProvince(prov);
    const dist = addr.district || districts[0] || 'Quận Hoàn Kiếm';
    const wards = getWardsByDistrict(prov, dist);

    setAddressForm({
      label: addr.label || 'Nhà riêng',
      tag: addr.tag || 'home',
      recipientName: addr.recipientName || '',
      phone: addr.phone || '',
      province: prov,
      district: dist,
      ward: addr.ward || wards[0] || '',
      streetAddress: addr.streetAddress || '',
      note: addr.note || '',
      isDefault: !!addr.isDefault
    });
    setShowAddressModal(true);
  };

  // Khi đổi Tỉnh / Thành phố trong form -> Tự cập nhật Quận/Huyện & Phường/Xã
  const handleProvinceChange = (prov) => {
    const districts = getDistrictsByProvince(prov);
    const firstDist = districts[0] || '';
    const wards = getWardsByDistrict(prov, firstDist);
    setAddressForm(prev => ({
      ...prev,
      province: prov,
      district: firstDist,
      ward: wards[0] || ''
    }));
  };

  // Khi đổi Quận / Huyện trong form -> Tự cập nhật Phường/Xã
  const handleDistrictChange = (dist) => {
    const wards = getWardsByDistrict(addressForm.province, dist);
    setAddressForm(prev => ({
      ...prev,
      district: dist,
      ward: wards[0] || ''
    }));
  };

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
      setMsg({ text: 'Đã tải ảnh đại diện từ máy tính. Hãy bấm "Lưu Thay Đổi Thông Tin" để áp dụng.', type: 'info' });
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

  // Lưu form Địa chỉ từ Popup Modal vào MongoDB
  const handleSaveAddressFromModal = async (e) => {
    e.preventDefault();
    if (!addressForm.recipientName.trim() || !addressForm.phone.trim() || !addressForm.streetAddress.trim()) {
      alert('Vui lòng điền đầy đủ tên người nhận, số điện thoại và số nhà / tên đường.');
      return;
    }

    let updatedList = [...addressList];

    if (editingAddressId) {
      // Chỉnh sửa địa chỉ đã có
      updatedList = updatedList.map((a) => {
        if ((a._id || a.id) === editingAddressId) {
          return {
            ...a,
            ...addressForm,
            isDefault: addressForm.isDefault || a.isDefault
          };
        }
        return addressForm.isDefault ? { ...a, isDefault: false } : a;
      });
    } else {
      // Thêm địa chỉ mới
      if (addressForm.isDefault) {
        updatedList = updatedList.map(a => ({ ...a, isDefault: false }));
      }
      updatedList.push({
        ...addressForm
      });
    }

    try {
      setLoading(true);
      const res = await updateProfile({ addresses: updatedList });
      if (res?.addresses) {
        setAddressList(res.addresses);
      } else {
        setAddressList(updatedList);
      }
      setShowAddressModal(false);
      setMsg({
        text: editingAddressId
          ? 'Đã cập nhật thông tin địa chỉ vào cơ sở dữ liệu thành công!'
          : 'Đã lưu địa chỉ nhận hàng mới vào cơ sở dữ liệu thành công!',
        type: 'success'
      });
    } catch (err) {
      setMsg({ text: err.response?.data?.message || err.message || 'Lưu địa chỉ thất bại', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Đặt làm địa chỉ mặc định
  const handleSetAddressAsDefault = async (addrId, e) => {
    if (e) e.stopPropagation();
    const updated = addressList.map((a) => ({
      ...a,
      isDefault: (a._id || a.id) === addrId
    }));

    try {
      setLoading(true);
      const res = await updateProfile({ addresses: updated });
      if (res?.addresses) setAddressList(res.addresses);
      else setAddressList(updated);
      setMsg({ text: 'Đã đặt làm địa chỉ nhận hàng mặc định!', type: 'success' });
    } catch (err) {
      setMsg({ text: err.response?.data?.message || err.message || 'Không thể đặt mặc định', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Xóa một địa chỉ
  const handleDeleteAddress = async (addrId, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm('Bạn có chắc chắn muốn xóa địa chỉ nhận hàng này?')) return;

    const next = addressList.filter((a) => (a._id || a.id) !== addrId);
    if (next.length > 0 && !next.some(a => a.isDefault)) {
      next[0].isDefault = true;
    }

    try {
      setLoading(true);
      const res = await updateProfile({ addresses: next });
      const finalList = res?.addresses || next;
      setAddressList(finalList);
      setMsg({ text: 'Đã xóa địa chỉ và lưu thay đổi vào cơ sở dữ liệu thành công!', type: 'success' });
    } catch (err) {
      setMsg({ text: err.response?.data?.message || err.message || 'Không thể xóa địa chỉ', type: 'error' });
    } finally {
      setLoading(false);
    }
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
    <div className="store-container-inner store-page-spacing">
      {/* Breadcrumb: Cân đối khoảng cách trên và dưới hoàn toàn bằng nhau (24px = 24px) */}
      <div className="solix-breadcrumb">
        <Link to="/">Trang chủ</Link>
        <ChevronRight size={14} />
        <span>Tài khoản của tôi</span>
      </div>

      {/* Profile Luxury Banner Header Card */}
      <div className="solix-card" style={{
        background: 'linear-gradient(135deg, #731328 0%, #8C1A33 60%, #580E1E 100%)',
        color: '#FDEFD6',
        padding: '28px 32px',
        marginBottom: '32px',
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
                width: '88px',
                height: '88px',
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
                width: '28px',
                height: '28px',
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
              <Camera size={14} />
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '8px' }}>
              <h1 style={{ fontSize: '23px', fontWeight: 900, fontFamily: 'var(--font-display)', margin: 0, color: '#FFFFFF' }}>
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
                {user?.role === 'admin' ? 'Quản Trị Viên (Admin)' : 'Thành Viên VIP'}
              </span>
            </div>

            <p style={{ fontSize: '13px', opacity: 0.9, margin: '0 0 12px', color: '#FDEFD6' }}>
              {user?.email || 'locvt@solixgifts.vn'} • Thành viên thân thiết Solix Gifts
            </p>

            <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', fontSize: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.12)', padding: '5px 12px', borderRadius: '8px' }}>
                <Star size={13} style={{ color: '#FDE68A' }} />
                <span>Hạng thành viên: <strong>VIP Gold</strong></span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.12)', padding: '5px 12px', borderRadius: '8px' }}>
                <MapPin size={13} style={{ color: '#FDE68A' }} />
                <span>Đã lưu vào CSDL: <strong>{addressList.length} địa chỉ</strong></span>
              </div>
            </div>
          </div>

          {/* Quick link button to Orders */}
          <div>
            <Link
              to="/orders/history"
              className="solix-btn-secondary"
              style={{ background: '#FDEFD6', color: '#731328', fontWeight: 800, padding: '11px 18px', fontSize: '13px' }}
            >
              <ShoppingBag size={15} /> Xem Đơn Hàng Của Tôi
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
          padding: '14px 20px',
          fontSize: '13px',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '26px'
        }}>
          {msg.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          <span>{msg.text}</span>
        </div>
      )}

      {/* Tab Navigation Đồng Nhất */}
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
          <MapPin size={16} /> Địa Chỉ Nhận Hàng ({addressList.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('security')}
          className={`solix-tab-btn ${activeTab === 'security' ? 'active' : ''}`}
        >
          <Lock size={16} /> Bảo Mật & Mật Khẩu
        </button>
      </div>

      {/* =========================================================================
          TAB 1: THÔNG TIN CÁ NHÂN (FORM TRẮNG - 6 MỤC CHIA 3 HÀNG, MỖI BÊN 3 CÁI)
          Chuẩn UI/UX: Tiêu đề gắn liền với ô nhập (6px), cách xa trường phía trên (26px)
          ========================================================================= */}
      {activeTab === 'profile' && (
        <div className="solix-card max-w-3xl" style={{ padding: '32px 36px', marginBottom: '40px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#731328', margin: '0 0 26px', fontFamily: 'var(--font-display)', borderBottom: '1px solid #F3DCB7', paddingBottom: '14px' }}>
            Hồ Sơ Tài Khoản Của Bạn
          </h3>

          <form onSubmit={handleSaveProfile}>
            {/* Lưới 6 trường chia 3 hàng, mỗi bên 3 cái (2 cột cân xứng và thông thoáng) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', columnGap: '28px', rowGap: '26px' }}>
              {/* Hàng 1 - Bên trái: Họ và tên */}
              <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  <User size={14} /> Họ và tên của bạn *
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  placeholder="Nhập họ và tên..."
                  className="solix-input"
                  style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#FFFDF9', padding: '12px 16px', fontSize: '13.5px', color: '#2A1016' }}
                />
              </div>

              {/* Hàng 1 - Bên phải: Số điện thoại */}
              <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  <Phone size={14} /> Số điện thoại liên hệ *
                </label>
                <input
                  type="tel"
                  required
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  placeholder="Ví dụ: 0988 888 888"
                  className="solix-input"
                  style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#FFFDF9', padding: '12px 16px', fontSize: '13.5px', color: '#2A1016' }}
                />
              </div>

              {/* Hàng 2 - Bên trái: Email đăng nhập */}
              <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  Email đăng nhập (Cố định)
                </label>
                <input
                  type="email"
                  disabled
                  value={profileForm.email}
                  className="solix-input"
                  style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#F8F3EA', color: '#6B4E54', padding: '12px 16px', fontSize: '13.5px' }}
                />
              </div>

              {/* Hàng 2 - Bên phải: Vai trò hệ thống */}
              <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  Vai trò trên hệ thống
                </label>
                <input
                  type="text"
                  disabled
                  value={profileForm.role}
                  className="solix-input"
                  style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#F8F3EA', color: '#6B4E54', fontWeight: 700, padding: '12px 16px', fontSize: '13.5px' }}
                />
              </div>

              {/* Hàng 3 - Bên trái: Giới tính */}
              <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  Giới tính
                </label>
                <select
                  value={profileForm.gender}
                  onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                  className="solix-select"
                  style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#FFFDF9', padding: '12px 16px', fontSize: '13.5px', color: '#2A1016' }}
                >
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                  <option value="Khác">Khác</option>
                </select>
              </div>

              {/* Hàng 3 - Bên phải: Ngày sinh */}
              <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  Ngày sinh (Nhận quà tri ân sinh nhật)
                </label>
                <input
                  type="date"
                  value={profileForm.birthday}
                  onChange={(e) => setProfileForm({ ...profileForm, birthday: e.target.value })}
                  className="solix-input"
                  style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#FFFDF9', padding: '12px 16px', fontSize: '13.5px', color: '#2A1016' }}
                />
              </div>
            </div>

            {/* Nút bấm lưu được tách riêng một khoảng thoáng rộng, không dính vào form */}
            <div style={{ paddingTop: '24px', marginTop: '30px', borderTop: '1px solid #F3DCB7' }}>
              <button
                type="submit"
                disabled={loading}
                className="solix-btn-primary"
                style={{ padding: '13px 34px', fontSize: '14px', borderRadius: '14px' }}
              >
                <Save size={16} /> {loading ? 'Đang lưu...' : 'Lưu Thay Đổi Thông Tin'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================================
          TAB 2: ĐỊA CHỈ NHẬN HÀNG (HIỂN THỊ TỪNG BUTTON ĐỊA CHỈ, BẤM MỞ POPUP)
          Tách rời nút bấm, không dính nhau, không có bất kỳ emoji nào
          ========================================================================= */}
      {activeTab === 'addresses' && (
        <div className="solix-card max-w-3xl" style={{ padding: '30px 34px', marginBottom: '40px' }}>
          {/* Header Tiêu Đề Đã Đổi Tên Thành "Địa chỉ nhận hàng" & Tách Nút "+ Thêm Địa Chỉ Mới" Thoáng Rộng */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', borderBottom: '1px solid #F3DCB7', paddingBottom: '20px', marginBottom: '28px' }}>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#731328', margin: '0 0 6px', fontFamily: 'var(--font-display)' }}>
                Địa Chỉ Nhận Hàng
              </h3>
              <p style={{ fontSize: '13px', color: '#6B4E54', margin: 0 }}>
                Danh sách các địa chỉ nhận hàng đã lưu. Bấm vào từng địa chỉ để mở cửa sổ xem hoặc chỉnh sửa chi tiết.
              </p>
            </div>

            {/* Nút "+ Thêm Địa Chỉ Mới" tách riêng biệt */}
            <button
              type="button"
              onClick={handleOpenAddNewAddress}
              className="solix-btn-primary"
              style={{ padding: '11px 22px', fontSize: '13.5px' }}
            >
              <Plus size={16} /> Thêm Địa Chỉ Mới
            </button>
          </div>

          {/* Danh Sách Các Button / Thẻ Địa Chỉ Để Khách Bấm Vào Mở Popup Xem Chi Tiết */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {addressList.map((addr, idx) => {
              const addrId = addr._id || addr.id || `addr-${idx}`;
              return (
                <div
                  key={addrId}
                  onClick={() => handleOpenEditAddress(addr)}
                  style={{
                    background: addr.isDefault ? '#FFFDF8' : '#FFFFFF',
                    border: addr.isDefault ? '2px solid #731328' : '1.5px solid #E8D2B4',
                    borderRadius: '16px',
                    padding: '20px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    boxShadow: '0 3px 12px rgba(115, 19, 40, 0.05)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    textAlign: 'left'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#731328';
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(115, 19, 40, 0.12)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = addr.isDefault ? '#731328' : '#E8D2B4';
                    e.currentTarget.style.boxShadow = '0 3px 12px rgba(115, 19, 40, 0.05)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                  title="Bấm để xem và sửa chi tiết địa chỉ này"
                >
                  <div>
                    {/* Header Thẻ: Nhãn Tên + Huy Hiệu Mặc Định (Hoàn toàn không có emoji) */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {addr.tag === 'home' ? <Home size={16} style={{ color: '#731328' }} /> : <Building size={16} style={{ color: '#731328' }} />}
                        <strong style={{ fontSize: '15px', color: '#2A1016' }}>{addr.label || 'Địa chỉ nhận'}</strong>
                      </div>

                      {addr.isDefault && (
                        <span style={{
                          fontSize: '11px',
                          fontWeight: 800,
                          background: '#731328',
                          color: '#FDEFD6',
                          padding: '3px 10px',
                          borderRadius: '12px',
                          letterSpacing: '0.4px'
                        }}>
                          Mặc định
                        </span>
                      )}
                    </div>

                    {/* Tên người nhận & SĐT */}
                    <div style={{ fontSize: '13.5px', color: '#2A1016', marginBottom: '8px' }}>
                      <strong>{addr.recipientName}</strong>
                      <span style={{ color: '#8C5963', margin: '0 6px' }}>•</span>
                      <span style={{ color: '#731328', fontWeight: 700 }}>{addr.phone}</span>
                    </div>

                    {/* Địa chỉ chi tiết */}
                    <div style={{ fontSize: '13px', color: '#6B4E54', lineHeight: 1.5, marginBottom: '10px' }}>
                      {[addr.streetAddress, addr.ward, addr.district, addr.province].filter(Boolean).join(', ')}
                    </div>

                    {addr.note && (
                      <div style={{ fontSize: '12px', color: '#8C5963', fontStyle: 'italic', background: '#FFF9ED', padding: '6px 10px', borderRadius: '8px', marginBottom: '14px' }}>
                        Ghi chú: {addr.note}
                      </div>
                    )}
                  </div>

                  {/* Hàng Nút Hành Động Ở Chân Thẻ: Tách Biệt Rõ Ràng */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #F3DCB7', paddingTop: '14px', marginTop: '12px' }}>
                    <span style={{ fontSize: '12.5px', color: '#0284C7', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Edit3 size={14} /> Bấm để xem & sửa
                    </span>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      {!addr.isDefault && (
                        <button
                          type="button"
                          onClick={(e) => handleSetAddressAsDefault(addrId, e)}
                          disabled={loading}
                          style={{
                            background: '#FFFDF9',
                            border: '1px solid #D59942',
                            color: '#731328',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            padding: '4px 10px',
                            borderRadius: '8px',
                            cursor: 'pointer'
                          }}
                        >
                          Đặt mặc định
                        </button>
                      )}

                      {addressList.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteAddress(addrId, e)}
                          disabled={loading}
                          style={{
                            background: 'none',
                            border: '1px solid #FECDD3',
                            color: '#BE123C',
                            padding: '4px 8px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            fontSize: '11.5px',
                            fontWeight: 600
                          }}
                          title="Xóa địa chỉ này"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* POPUP MODAL XEM & SỬA ĐỊA CHỈ (CHUẨN FORM TRẮNG, THANH CUỘN LỌT THỎM KHÔNG TRÀN, KHÔNG CÓ EMOJI) */}
          {showAddressModal && (
            <div className="solix-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setShowAddressModal(false); }}>
              <div className="solix-modal-dialog">
                {/* Header Popup Cố Định */}
                <div className="solix-modal-header">
                  <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#731328', margin: 0, fontFamily: 'var(--font-display)' }}>
                    {editingAddressId ? 'Chi Tiết & Chỉnh Sửa Địa Chỉ' : 'Thêm Địa Chỉ Nhận Hàng Mới'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddressModal(false)}
                    style={{ background: 'none', border: 'none', fontSize: '18px', color: '#8C5963', cursor: 'pointer', padding: '4px 8px' }}
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Body Cuộn Thoáng Đãng (Thanh trượt lọt thỏm cách xa góc bo) */}
                <div className="solix-modal-body">
                  <form id="address-modal-form" onSubmit={handleSaveAddressFromModal} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', columnGap: '20px', rowGap: '20px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                        <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                          Tên người nhận quà *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ví dụ: Vũ Tiến Lộc"
                          value={addressForm.recipientName}
                          onChange={(e) => setAddressForm({ ...addressForm, recipientName: e.target.value })}
                          className="solix-input"
                          style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#FFFDF9', padding: '12px 16px', fontSize: '13.5px', color: '#2A1016' }}
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                        <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                          Số điện thoại người nhận *
                        </label>
                        <input
                          type="tel"
                          required
                          placeholder="Ví dụ: 0988 888 888"
                          value={addressForm.phone}
                          onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                          className="solix-input"
                          style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#FFFDF9', padding: '12px 16px', fontSize: '13.5px', color: '#2A1016' }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', columnGap: '20px', rowGap: '20px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                        <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                          Tên nhãn gợi nhớ
                        </label>
                        <input
                          type="text"
                          placeholder="Ví dụ: Nhà riêng, Văn phòng công ty, Biệt thự..."
                          value={addressForm.label}
                          onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
                          className="solix-input"
                          style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#FFFDF9', padding: '12px 16px', fontSize: '13.5px', color: '#2A1016' }}
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                        <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                          Loại địa điểm
                        </label>
                        <select
                          value={addressForm.tag}
                          onChange={(e) => setAddressForm({ ...addressForm, tag: e.target.value })}
                          className="solix-select"
                          style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#FFFDF9', padding: '12px 16px', fontSize: '13.5px', color: '#2A1016' }}
                        >
                          <option value="home">Nhà riêng / Căn hộ</option>
                          <option value="office">Văn phòng / Công ty</option>
                          <option value="other">Khác</option>
                        </select>
                      </div>
                    </div>

                    {/* HÀNG CHỌN TỈNH THÀNH - QUẬN HUYỆN - PHƯỜNG XÃ CHUẨN MENU SELECT */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', columnGap: '16px', rowGap: '16px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                        <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                          Tỉnh / Thành phố *
                        </label>
                        <select
                          value={addressForm.province}
                          onChange={(e) => handleProvinceChange(e.target.value)}
                          className="solix-select"
                          style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#FFFDF9', padding: '12px 16px', fontSize: '13.5px', color: '#2A1016' }}
                        >
                          {PROVINCE_NAMES.map((prov) => (
                            <option key={prov} value={prov}>{prov}</option>
                          ))}
                        </select>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                        <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                          Quận / Huyện *
                        </label>
                        <select
                          value={addressForm.district}
                          onChange={(e) => handleDistrictChange(e.target.value)}
                          className="solix-select"
                          style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#FFFDF9', padding: '12px 16px', fontSize: '13.5px', color: '#2A1016' }}
                        >
                          {getDistrictsByProvince(addressForm.province).map((dist) => (
                            <option key={dist} value={dist}>{dist}</option>
                          ))}
                        </select>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                        <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                          Phường / Xã
                        </label>
                        <select
                          value={addressForm.ward}
                          onChange={(e) => setAddressForm({ ...addressForm, ward: e.target.value })}
                          className="solix-select"
                          style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#FFFDF9', padding: '12px 16px', fontSize: '13.5px', color: '#2A1016' }}
                        >
                          {getWardsByDistrict(addressForm.province, addressForm.district).map((w) => (
                            <option key={w} value={w}>{w}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                      <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                        Số nhà, ngõ/ngách, tên đường chi tiết *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ví dụ: Số 18 Phố Tràng Tiền, Tòa nhà Indochina"
                        value={addressForm.streetAddress}
                        onChange={(e) => setAddressForm({ ...addressForm, streetAddress: e.target.value })}
                        className="solix-input"
                        style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#FFFDF9', padding: '12px 16px', fontSize: '13.5px', color: '#2A1016' }}
                      />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                      <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                        Ghi chú giao hàng
                      </label>
                      <input
                        type="text"
                        placeholder="Ví dụ: Giao giờ hành chính, gọi trước 15 phút"
                        value={addressForm.note}
                        onChange={(e) => setAddressForm({ ...addressForm, note: e.target.value })}
                        className="solix-input"
                        style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#FFFDF9', padding: '12px 16px', fontSize: '13.5px', color: '#2A1016' }}
                      />
                    </div>

                    <div style={{ paddingTop: '8px' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13.5px', fontWeight: 600, color: '#731328', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={addressForm.isDefault}
                          onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                          style={{ width: '17px', height: '17px', accentColor: '#731328' }}
                        />
                        Đặt làm địa chỉ nhận quà tặng mặc định
                      </label>
                    </div>
                  </form>
                </div>

                {/* Footer Popup Cố Định Với Các Nút Bấm Tách Rõ Ràng */}
                <div className="solix-modal-footer">
                  <button
                    type="button"
                    onClick={() => setShowAddressModal(false)}
                    className="solix-btn-outline"
                    style={{ padding: '11px 22px', fontSize: '13.5px' }}
                  >
                    Đóng
                  </button>
                  <button
                    type="submit"
                    form="address-modal-form"
                    disabled={loading}
                    className="solix-btn-primary"
                    style={{ padding: '11px 26px', fontSize: '13.5px' }}
                  >
                    {loading ? 'Đang lưu vào CSDL...' : editingAddressId ? 'Cập Nhật Địa Chỉ' : 'Lưu Vào Cơ Sở Dữ Liệu'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 3: BẢO MẬT & MẬT KHẨU (FORM TRẮNG ĐỒNG NHẤT)
          ========================================================================= */}
      {activeTab === 'security' && (
        <div className="solix-card max-w-3xl" style={{ padding: '30px 34px', marginBottom: '40px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#731328', margin: '0 0 16px', fontFamily: 'var(--font-display)', borderBottom: '1px solid #F3DCB7', paddingBottom: '14px' }}>
            Đổi Mật Khẩu Đăng Nhập
          </h3>

          <p style={{ fontSize: '13px', color: '#6B4E54', marginBottom: '24px' }}>
            Để bảo vệ thông tin tài khoản và đơn hàng của bạn, vui lòng không chia sẻ mật khẩu cho người khác.
          </p>

          <form onSubmit={handleUpdatePassword}>
            <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left', marginBottom: '24px' }}>
              <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                Mật khẩu hiện tại *
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  placeholder="Nhập mật khẩu bạn đang dùng..."
                  value={securityForm.password}
                  onChange={(e) => setSecurityForm({ ...securityForm, password: e.target.value })}
                  className="solix-input"
                  style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#FFFDF9', padding: '12px 44px 12px 16px', fontSize: '13.5px', color: '#2A1016' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords(!showPasswords)}
                  style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#8C5963', cursor: 'pointer' }}
                >
                  {showPasswords ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', columnGap: '28px', rowGap: '24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  Mật khẩu mới (Tối thiểu 6 ký tự) *
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  placeholder="Nhập mật khẩu mới..."
                  value={securityForm.newPassword}
                  onChange={(e) => setSecurityForm({ ...securityForm, newPassword: e.target.value })}
                  className="solix-input"
                  style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#FFFDF9', padding: '12px 16px', fontSize: '13.5px', color: '#2A1016' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                <label style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#731328', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  Xác nhận mật khẩu mới *
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  placeholder="Nhập lại mật khẩu mới..."
                  value={securityForm.confirmPassword}
                  onChange={(e) => setSecurityForm({ ...securityForm, confirmPassword: e.target.value })}
                  className="solix-input"
                  style={{ borderRadius: '12px', border: '1.5px solid #E8D2B4', background: '#FFFDF9', padding: '12px 16px', fontSize: '13.5px', color: '#2A1016' }}
                />
              </div>
            </div>

            <div style={{ paddingTop: '24px', marginTop: '30px', borderTop: '1px solid #F3DCB7' }}>
              <button
                type="submit"
                disabled={loading}
                className="solix-btn-primary"
                style={{ padding: '13px 32px', fontSize: '14px' }}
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
