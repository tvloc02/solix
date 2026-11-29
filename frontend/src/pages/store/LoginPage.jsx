import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Mail, Lock, User, Phone, Sparkles, Gift, ShieldAlert, Briefcase, Truck, UserCheck } from 'lucide-react';

const LoginPage = () => {
  const location = useLocation();
  const [isRegister, setIsRegister] = useState(Boolean(location.state?.isRegister));

  useEffect(() => {
    if (location.state?.isRegister !== undefined) {
      setIsRegister(Boolean(location.state.isRegister));
    }
  }, [location.state]);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    address: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let loggedUser;
      if (isRegister) {
        loggedUser = await register(form);
      } else {
        loggedUser = await login(form.email, form.password);
      }

      // Route based on role
      if (loggedUser.role === 'admin') navigate('/admin');
      else if (loggedUser.role === 'manager') navigate('/manager');
      else if (loggedUser.role === 'staff') navigate('/staff');
      else navigate('/');
    } catch (err) {
      setError(err.message || 'Đã có lỗi xảy ra.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (email, password = '123456') => {
    setForm(prev => ({ ...prev, email, password }));
  };

  return (
    <div className="max-w-md mx-auto px-6 py-14">
      <div className="bg-white/95 text-slate-900 border border-white/80 rounded-3xl p-8 backdrop-blur-2xl shadow-2xl">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-[#731328] flex items-center justify-center mx-auto mb-3 shadow-lg shadow-[#731328]/30 text-[#FDEFD6]">
            <Gift className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#731328]">
            {isRegister ? 'Đăng Ký Tài Khoản' : 'Chào Mừng Đến Với SOLIX GIFTS'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isRegister ? 'Tạo tài khoản để nhận voucher và đặt giỏ quà Tết thần tốc' : 'Đăng nhập vào tài khoản khách hàng hoặc quản trị quà tặng'}
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-medium mb-5">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {isRegister && (
            <Input
              label="Họ và tên"
              icon={User}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Nguyễn Văn A"
              className="bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-sky-500"
              required
            />
          )}

          <Input
            label="Tài khoản hoặc Email"
            type="text"
            icon={User}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="locvt hoặc email của bạn..."
            className="bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-[#731328]"
            required
          />

          <Input
            label="Mật khẩu"
            type="password"
            icon={Lock}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="••••••••"
            className="bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-sky-500"
            required
          />

          {isRegister && (
            <Input
              label="Số điện thoại"
              icon={Phone}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="0912 345 678"
              className="bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-sky-500"
            />
          )}

          <Button
            type="submit"
            loading={loading}
            className="w-full bg-gradient-to-r from-sky-600 via-sky-500 to-sky-400 hover:from-sky-700 hover:to-sky-500 text-white font-bold justify-center py-3 mt-4 shadow-lg shadow-sky-500/25 rounded-xl"
          >
            {isRegister ? 'Hoàn tất đăng ký' : 'Đăng nhập ngay'}
          </Button>
        </form>

        <div className="text-center mt-6 pt-4 border-t border-slate-200 text-xs text-slate-500">
          {isRegister ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}{' '}
          <button
            onClick={() => { setIsRegister(!isRegister); setError(''); }}
            className="text-sky-600 font-bold hover:underline ml-1"
          >
            {isRegister ? 'Đăng nhập ngay' : 'Đăng ký miễn phí'}
          </button>
        </div>

        {/* Quick Demo Switcher */}
        <div className="mt-8 pt-4 border-t border-slate-200">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 text-center">
            Tài khoản demo sẵn mật khẩu: 123456
          </p>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <button
              onClick={() => handleQuickLogin('locvt', 'Tvloc02@')}
              className="p-2 rounded-xl bg-[#FDEFD6] hover:bg-[#F3DCB7] text-[#731328] font-bold border border-[#731328]/40 text-left font-mono transition-colors flex items-center gap-1.5 col-span-2 shadow-sm"
            >
              <ShieldAlert className="w-4 h-4 text-[#731328]" />
              <span>Admin Mới: locvt (Tvloc02@)</span>
            </button>
            <button
              onClick={() => handleQuickLogin('admin@solixfood.vn')}
              className="p-2 rounded-xl bg-slate-100 hover:bg-[#FDEFD6] text-slate-700 hover:text-[#731328] border border-slate-200 text-left font-mono transition-colors flex items-center gap-1.5"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-[#731328]" />
              <span>Admin Demo</span>
            </button>
            <button
              onClick={() => handleQuickLogin('manager@solixfood.vn')}
              className="p-2 rounded-xl bg-slate-100 hover:bg-[#FDEFD6] text-slate-700 hover:text-[#731328] border border-slate-200 text-left font-mono transition-colors flex items-center gap-1.5"
            >
              <Briefcase className="w-3.5 h-3.5 text-[#731328]" />
              <span>Manager</span>
            </button>
            <button
              onClick={() => handleQuickLogin('staff@solixfood.vn')}
              className="p-2 rounded-xl bg-slate-100 hover:bg-[#FDEFD6] text-slate-700 hover:text-[#731328] border border-slate-200 text-left font-mono transition-colors flex items-center gap-1.5"
            >
              <Truck className="w-3.5 h-3.5 text-[#731328]" />
              <span>Staff</span>
            </button>
            <button
              onClick={() => handleQuickLogin('khachhang@gmail.com')}
              className="p-2 rounded-xl bg-slate-100 hover:bg-[#FDEFD6] text-slate-700 hover:text-[#731328] border border-slate-200 text-left font-mono transition-colors flex items-center gap-1.5"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#731328]" />
              <span>Customer</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
