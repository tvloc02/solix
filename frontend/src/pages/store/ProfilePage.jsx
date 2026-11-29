import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { User, Phone, MapPin, Lock, Save } from 'lucide-react';

const ProfilePage = () => {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    password: '',
    newPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg({ text: '', type: '' });
    try {
      await updateProfile(form);
      setMsg({ text: 'Cập nhật thông tin thành công!', type: 'success' });
    } catch (err) {
      setMsg({ text: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-6 py-12">
      <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-xl">
        <div className="flex items-center gap-4 mb-8">
          <img
            src={user?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
            alt="Avatar"
            className="w-16 h-16 rounded-full border-2 border-pink-500 object-cover shadow-lg shadow-pink-500/20"
          />
          <div>
            <h1 className="text-xl font-bold text-white">{user?.name}</h1>
            <span className="text-xs text-pink-400 font-semibold uppercase">{user?.role}</span>
            <p className="text-xs text-slate-400">{user?.email}</p>
          </div>
        </div>

        {msg.text && (
          <div className={`p-3 rounded-xl mb-6 text-xs font-semibold ${msg.type === 'success' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'}`}>
            {msg.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Họ và tên"
            icon={User}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <Input
            label="Số điện thoại"
            icon={Phone}
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <Input
            label="Địa chỉ giao hàng mặc định"
            icon={MapPin}
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />

          <div className="border-t border-white/10 pt-4 mt-6">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Đổi mật khẩu (tùy chọn)</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Mật khẩu hiện tại"
                type="password"
                icon={Lock}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <Input
                label="Mật khẩu mới"
                type="password"
                icon={Lock}
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              />
            </div>
          </div>

          <Button
            type="submit"
            loading={loading}
            icon={Save}
            className="w-full btn-pill-primary justify-center mt-6 py-3"
          >
            Lưu thay đổi
          </Button>
        </form>
      </div>
    </div>
  );
};

export default ProfilePage;
