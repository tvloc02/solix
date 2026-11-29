import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
  User, Phone, MapPin, Lock, Save, Camera, CheckCircle,
  AlertCircle, Home, Building, Plus, Trash2, Eye, EyeOff,
  ShoppingBag, ChevronRight, Star, Sparkles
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
  const [selectedAddressIndex, setSelectedAddressIndex] = useState(0); // Chỉ mục địa chỉ đang chọn xem/sửa
  const [isAddingNewAddress, setIsAddingNewAddress] = useState(false); // Trạng thái thêm mới

  // Form địa chỉ nhận hàng (hiển thị trực tiếp trong card trắng đồng nhất)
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

      // Điền địa chỉ mặc định hoặc địa chỉ đầu tiên vào form trắng
      const defaultIdx = list.findIndex(a => a.isDefault);
      const activeIdx = defaultIdx >= 0 ? defaultIdx : 0;
      setSelectedAddressIndex(activeIdx);
      if (list[activeIdx]) {
        loadAddressToForm(list[activeIdx]);
      }
    }
  }, [user]);

  // Nạp dữ liệu của một địa chỉ vào form trắng
  const loadAddressToForm = (addr) => {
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
  };

  // Chuyển chọn một địa chỉ trong danh sách
  const handleSelectAddressTab = (idx) => {
    setIsAddingNewAddress(false);
    setSelectedAddressIndex(idx);
    if (addressList[idx]) {
      loadAddressToForm(addressList[idx]);
    }
  };

  // Bật chế độ thêm địa chỉ mới
  const handleStartAddNewAddress = () => {
    setIsAddingNewAddress(true);
    const prov = 'Hà Nội';
    const districts = getDistrictsByProvince(prov);
    const dist = districts[0] || 'Quận Hoàn Kiếm';
    const wards = getWardsByDistrict(prov, dist);

    setAddressForm({
      label: 'Địa chỉ mới',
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

  // Lưu form Địa chỉ nhận hàng (Tab 2) trực tiếp vào MongoDB
  const handleSaveAddressForm = async (e) => {
    e.preventDefault();
    if (!addressForm.recipientName.trim() || !addressForm.phone.trim() || !addressForm.streetAddress.trim()) {
      alert('Vui lòng điền đầy đủ tên người nhận, số điện thoại và số nhà / tên đường.');
      return;
    }

    let updatedList = [...addressList];

    if (isAddingNewAddress) {
      // Thêm mới
      if (addressForm.isDefault) {
        updatedList = updatedList.map(a => ({ ...a, isDefault: false }));
      }
      updatedList.push({ ...addressForm });
      setSelectedAddressIndex(updatedList.length - 1);
    } else {
      // Chỉnh sửa địa chỉ hiện tại đang chọn
      const currentAddr = addressList[selectedAddressIndex];
      const targetId = currentAddr?._id || currentAddr?.id;

      updatedList = updatedList.map((a, idx) => {
        if (idx === selectedAddressIndex || (targetId && (a._id || a.id) === targetId)) {
          return {
            ...a,
            ...addressForm,
            isDefault: addressForm.isDefault || a.isDefault
          };
        }
        return addressForm.isDefault ? { ...a, isDefault: false } : a;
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
      setIsAddingNewAddress(false);
      setMsg({
        text: isAddingNewAddress
          ? 'Đã thêm và lưu địa chỉ nhận hàng mới vào cơ sở dữ liệu thành công!'
          : 'Đã cập nhật thông tin địa chỉ nhận hàng vào cơ sở dữ liệu thành công!',
        type: 'success'
      });
    } catch (err) {
      setMsg({ text: err.response?.data?.message || err.message || 'Lưu địa chỉ thất bại', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Xóa địa chỉ đang chọn
  const handleDeleteCurrentAddress = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa địa chỉ nhận hàng này?')) return;

    const currentAddr = addressList[selectedAddressIndex];
    const targetId = currentAddr?._id || currentAddr?.id;

    const next = addressList.filter((a, idx) => idx !== selectedAddressIndex && (a._id || a.id) !== targetId);
    if (next.length > 0 && !next.some(a => a.isDefault)) {
      next[0].isDefault = true;
    }

    try {
      setLoading(true);
      const res = await updateProfile({ addresses: next });
      const finalList = res?.addresses || next;
      setAddressList(finalList);
      setSelectedAddressIndex(0);
      if (finalList[0]) {
        loadAddressToForm(finalList[0]);
      }
      setIsAddingNewAddress(false);
      setMsg({ text: 'Đã xóa địa chỉ và lưu thay đổi vào cơ sở dữ liệu thành công!', type: 'success' });
    } catch (err) {
      setMsg({ text: err.response?.data?.message || err.message || 'Không thể xóa địa chỉ', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Đặt địa chỉ đang chọn làm mặc định
  const handleSetCurrentAddressAsDefault = async () => {
    const updated = addressList.map((a, idx) => ({
      ...a,
      isDefault: idx === selectedAddressIndex
    }));

    try {
      setLoading(true);
      const res = await updateProfile({ addresses: updated });
      if (res?.addresses) setAddressList(res.addresses);
      else setAddressList(updated);
      setAddressForm(prev => ({ ...prev, isDefault: true }));
      setMsg({ text: 'Đã đặt địa chỉ này làm địa chỉ nhận hàng mặc định!', type: 'success' });
    } catch (err) {
      setMsg({ text: err.response?.data?.message || err.message || 'Không thể đặt mặc định', type: 'error' });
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
      {/* Breadcrumb: Cân đối khoảng cách trên (24px) và dưới (24px) hoàn toàn bằng nhau */}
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' }}>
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

            <p style={{ fontSize: '13px', opacity: 0.9, margin: '0 0 10px', color: '#FDEFD6' }}>
              {user?.email || 'locvt@solixgifts.vn'} • Thành viên thân thiết Solix Gifts
            </p>

            <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', fontSize: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.12)', padding: '4px 10px', borderRadius: '8px' }}>
                <Star size={13} style={{ color: '#FDE68A' }} />
                <span>Hạng thành viên: <strong>VIP Gold</strong></span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.12)', padding: '4px 10px', borderRadius: '8px' }}>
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
              style={{ background: '#FDEFD6', color: '#731328', fontWeight: 800, padding: '10px 18px', fontSize: '12.5px' }}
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
          padding: '12px 18px',
          fontSize: '13px',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '24px'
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
          ========================================================================= */}
      {activeTab === 'profile' && (
        <div className="solix-card max-w-3xl" style={{ marginBottom: '40px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#731328', margin: '0 0 20px', fontFamily: 'var(--font-display)', borderBottom: '1px solid #F3DCB7', paddingBottom: '12px' }}>
            Hồ Sơ Tài Khoản Của Bạn
          </h3>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            {/* Lưới 6 trường chia 3 hàng, mỗi bên 3 cái (2 cột cân xứng) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              {/* Hàng 1 - Bên trái: Họ và tên */}
              <div className="solix-field-group" style={{ margin: 0 }}>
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

              {/* Hàng 1 - Bên phải: Số điện thoại */}
              <div className="solix-field-group" style={{ margin: 0 }}>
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

              {/* Hàng 2 - Bên trái: Email đăng nhập */}
              <div className="solix-field-group" style={{ margin: 0 }}>
                <label className="solix-label">
                  Email đăng nhập (Cố định)
                </label>
                <input
                  type="email"
                  disabled
                  value={profileForm.email}
                  className="solix-input"
                  style={{ background: '#F8F3EA', color: '#6B4E54' }}
                />
              </div>

              {/* Hàng 2 - Bên phải: Vai trò hệ thống */}
              <div className="solix-field-group" style={{ margin: 0 }}>
                <label className="solix-label">
                  Vai trò trên hệ thống
                </label>
                <input
                  type="text"
                  disabled
                  value={profileForm.role}
                  className="solix-input"
                  style={{ background: '#F8F3EA', color: '#6B4E54', fontWeight: 700 }}
                />
              </div>

              {/* Hàng 3 - Bên trái: Giới tính */}
              <div className="solix-field-group" style={{ margin: 0 }}>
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

              {/* Hàng 3 - Bên phải: Ngày sinh */}
              <div className="solix-field-group" style={{ margin: 0 }}>
                <label className="solix-label">Ngày sinh (Nhận quà tri ân sinh nhật)</label>
                <input
                  type="date"
                  value={profileForm.birthday}
                  onChange={(e) => setProfileForm({ ...profileForm, birthday: e.target.value })}
                  className="solix-input"
                />
              </div>
            </div>

            <div style={{ paddingTop: '14px', borderTop: '1px solid #F3DCB7' }}>
              <button
                type="submit"
                disabled={loading}
                className="solix-btn-primary"
                style={{ padding: '12px 28px' }}
              >
                <Save size={16} /> {loading ? 'Đang lưu...' : 'Lưu Thay Đổi Thông Tin'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================================
          TAB 2: ĐỊA CHỈ NHẬN HÀNG (FORM TRẮNG ĐỒNG NHẤT 100% VỚI THÔNG TIN & ĐỔI MK)
          ========================================================================= */}
      {activeTab === 'addresses' && (
        <div className="solix-card max-w-3xl" style={{ marginBottom: '40px' }}>
          {/* Header Tiêu Đề Đã Đổi Tên Thành "Địa chỉ nhận hàng" */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px', borderBottom: '1px solid #F3DCB7', paddingBottom: '16px', marginBottom: '24px' }}>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#731328', margin: '0 0 4px', fontFamily: 'var(--font-display)' }}>
                Địa Chỉ Nhận Hàng
              </h3>
              <p style={{ fontSize: '12.5px', color: '#6B4E54', margin: 0 }}>
                Lưu vào cơ sở dữ liệu để tự động điền khi thanh toán đơn quà tặng.
              </p>
            </div>

            {/* Nút "+ Thêm Địa Chỉ Mới" đã được tách khoảng cách thoáng đãng, không bị dính vào form */}
            <button
              type="button"
              onClick={handleStartAddNewAddress}
              className={isAddingNewAddress ? 'solix-btn-secondary' : 'solix-btn-primary'}
              style={{ padding: '9px 18px', fontSize: '13px' }}
            >
              <Plus size={15} /> Thêm Địa Chỉ Mới
            </button>
          </div>

          {/* Dải Thẻ Chọn Địa Chỉ (Tabs Nhỏ) Giúp Người Dùng Chuyển Nhanh Giữa Các Địa Chỉ Đã Lưu */}
          {addressList.length > 0 && (
            <div style={{ marginBottom: '24px' }}>
              <label className="solix-label" style={{ marginBottom: '8px' }}>
                Chọn địa chỉ cần xem hoặc chỉnh sửa:
              </label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {addressList.map((addr, idx) => {
                  const isCurrent = !isAddingNewAddress && selectedAddressIndex === idx;
                  return (
                    <button
                      key={addr._id || addr.id || idx}
                      type="button"
                      onClick={() => handleSelectAddressTab(idx)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 14px',
                        borderRadius: '12px',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        border: isCurrent ? '2px solid #731328' : '1.5px solid #E8D2B4',
                        background: isCurrent ? '#FFF5E6' : '#FFFDF9',
                        color: isCurrent ? '#731328' : '#6B4E54',
                        boxShadow: isCurrent ? '0 3px 10px rgba(115,19,40,0.1)' : 'none'
                      }}
                    >
                      {addr.tag === 'home' ? <Home size={13} /> : <Building size={13} />}
                      <span>{addr.label || `Địa chỉ ${idx + 1}`}</span>
                      {addr.isDefault && (
                        <span style={{ fontSize: '10px', background: '#731328', color: '#FDEFD6', padding: '1px 6px', borderRadius: '8px', fontWeight: 800 }}>
                          Mặc định
                        </span>
                      )}
                    </button>
                  );
                })}

                {isAddingNewAddress && (
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: '12px',
                    fontSize: '12.5px',
                    fontWeight: 800,
                    border: '2px dashed #731328',
                    background: '#FEF3C7',
                    color: '#731328'
                  }}>
                    <Plus size={14} /> Đang nhập địa chỉ mới...
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Form Nhập Địa Chỉ Trên Nền Card Trắng Đồng Nhất Hoàn Toàn Với Tab 1 & Tab 3 */}
          <form onSubmit={handleSaveAddressForm} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              <div className="solix-field-group" style={{ margin: 0 }}>
                <label className="solix-label">Tên người nhận quà *</label>
                <input
                  type="text"
                  required
                  placeholder="VD: Vũ Tiến Lộc"
                  value={addressForm.recipientName}
                  onChange={(e) => setAddressForm({ ...addressForm, recipientName: e.target.value })}
                  className="solix-input"
                />
              </div>

              <div className="solix-field-group" style={{ margin: 0 }}>
                <label className="solix-label">Số điện thoại người nhận *</label>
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              <div className="solix-field-group" style={{ margin: 0 }}>
                <label className="solix-label">Tên nhãn địa chỉ (Gợi nhớ)</label>
                <input
                  type="text"
                  placeholder="VD: Nhà riêng, Văn phòng công ty, Biệt thự..."
                  value={addressForm.label}
                  onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
                  className="solix-input"
                />
              </div>

              <div className="solix-field-group" style={{ margin: 0 }}>
                <label className="solix-label">Loại địa điểm</label>
                <select
                  value={addressForm.tag}
                  onChange={(e) => setAddressForm({ ...addressForm, tag: e.target.value })}
                  className="solix-select"
                >
                  <option value="home">Nhà riêng / Căn hộ 🏠</option>
                  <option value="office">Văn phòng / Công ty 🏢</option>
                  <option value="other">Khác 📍</option>
                </select>
              </div>
            </div>

            {/* Menu Dropdown Chọn Tỉnh/Thành - Quận/Huyện - Phường/Xã (Không phải nhập tay) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="solix-field-group" style={{ margin: 0 }}>
                <label className="solix-label">Tỉnh / Thành phố *</label>
                <select
                  value={addressForm.province}
                  onChange={(e) => handleProvinceChange(e.target.value)}
                  className="solix-select"
                >
                  {PROVINCE_NAMES.map((prov) => (
                    <option key={prov} value={prov}>{prov}</option>
                  ))}
                </select>
              </div>

              <div className="solix-field-group" style={{ margin: 0 }}>
                <label className="solix-label">Quận / Huyện *</label>
                <select
                  value={addressForm.district}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  className="solix-select"
                >
                  {getDistrictsByProvince(addressForm.province).map((dist) => (
                    <option key={dist} value={dist}>{dist}</option>
                  ))}
                </select>
              </div>

              <div className="solix-field-group" style={{ margin: 0 }}>
                <label className="solix-label">Phường / Xã</label>
                <select
                  value={addressForm.ward}
                  onChange={(e) => setAddressForm({ ...addressForm, ward: e.target.value })}
                  className="solix-select"
                >
                  {getWardsByDistrict(addressForm.province, addressForm.district).map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="solix-field-group" style={{ margin: 0 }}>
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

            <div className="solix-field-group" style={{ margin: 0 }}>
              <label className="solix-label">Ghi chú giao hàng</label>
              <input
                type="text"
                placeholder="VD: Bấm chuông tầng 2, gửi bảo vệ nếu vắng mặt"
                value={addressForm.note}
                onChange={(e) => setAddressForm({ ...addressForm, note: e.target.value })}
                className="solix-input"
              />
            </div>

            {/* Checkbox đặt làm mặc định */}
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

            {/* Hàng Nút Bấm Lưu & Xóa Được Tách Biệt Rõ Ràng */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', paddingTop: '16px', borderTop: '1px solid #F3DCB7' }}>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="submit"
                  disabled={loading}
                  className="solix-btn-primary"
                  style={{ padding: '12px 28px' }}
                >
                  <Save size={16} /> {loading ? 'Đang lưu vào CSDL...' : isAddingNewAddress ? 'Lưu Địa Chỉ Mới Vào CSDL' : 'Lưu Thay Đổi Địa Chỉ'}
                </button>

                {!isAddingNewAddress && !addressForm.isDefault && (
                  <button
                    type="button"
                    onClick={handleSetCurrentAddressAsDefault}
                    disabled={loading}
                    className="solix-btn-secondary"
                    style={{ padding: '11px 18px', fontSize: '13px' }}
                  >
                    ★ Đặt Làm Mặc Định
                  </button>
                )}
              </div>

              {!isAddingNewAddress && addressList.length > 1 && (
                <button
                  type="button"
                  onClick={handleDeleteCurrentAddress}
                  disabled={loading}
                  style={{
                    background: 'none',
                    border: '1.5px solid #FECDD3',
                    color: '#BE123C',
                    padding: '10px 16px',
                    borderRadius: '12px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Trash2 size={15} /> Xóa Địa Chỉ Này
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* =========================================================================
          TAB 3: BẢO MẬT & MẬT KHẨU (FORM TRẮNG ĐỒNG NHẤT)
          ========================================================================= */}
      {activeTab === 'security' && (
        <div className="solix-card max-w-3xl" style={{ marginBottom: '40px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#731328', margin: '0 0 16px', fontFamily: 'var(--font-display)', borderBottom: '1px solid #F3DCB7', paddingBottom: '12px' }}>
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
            </div>

            <div style={{ paddingTop: '14px', borderTop: '1px solid #F3DCB7' }}>
              <button
                type="submit"
                disabled={loading}
                className="solix-btn-primary"
                style={{ padding: '12px 28px' }}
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
