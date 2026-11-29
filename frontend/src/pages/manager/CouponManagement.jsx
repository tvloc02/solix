import React, { useState, useEffect } from 'react';
import axiosClient from '../../api/axiosClient';
import ManagementTable from '../../components/management/ManagementTable';
import Loading from '../../components/common/Loading';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Plus, Tag } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';

const CouponManagement = () => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: 20,
    minOrderValue: 100000,
    maxDiscount: 50000,
    usageLimit: 100
  });

  const fetchCoupons = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/coupons');
      setCoupons(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post('/coupons', form);
      setModalOpen(false);
      fetchCoupons();
    } catch (err) {
      alert(err.message);
    }
  };

  const columns = [
    {
      header: 'Mã Code',
      accessor: 'code',
      render: (r) => <span className="font-mono font-bold text-pink-400 text-sm px-2.5 py-1 bg-pink-500/10 rounded-lg border border-pink-500/20">{r.code}</span>
    },
    { header: 'Mô tả', accessor: 'description' },
    {
      header: 'Mức giảm',
      accessor: 'discountValue',
      render: (r) => r.discountType === 'percentage' ? `${r.discountValue}%` : formatCurrency(r.discountValue)
    },
    { header: 'Đơn tối thiểu', accessor: 'minOrderValue', render: (r) => formatCurrency(r.minOrderValue) },
    { header: 'Đã dùng / Giới hạn', accessor: 'usedCount', render: (r) => <span className="font-mono">{r.usedCount} / {r.usageLimit}</span> }
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Quản Lý Mã Giảm Giá & Khuyến Mãi</h1>
          <p className="text-xs text-slate-400 mt-1">Tạo voucher SOLIX50, FREESHIP... để kích cầu khách hàng đặt món</p>
        </div>
        <Button onClick={() => setModalOpen(true)} icon={Plus} size="sm">
          Tạo mã mới
        </Button>
      </div>

      <div className="mgmt-card">
        {loading ? <Loading text="Đang tải mã giảm giá..." /> : <ManagementTable columns={columns} data={coupons} />}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Tạo mã giảm giá mới">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Mã giảm giá (In hoa)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required />
          <Input label="Mô tả ưu đãi" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-1.5">Loại giảm</label>
              <select
                value={form.discountType}
                onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 outline-none"
              >
                <option value="percentage">Phần trăm (%)</option>
                <option value="fixed">Số tiền cố định (VNĐ)</option>
              </select>
            </div>
            <Input label="Giá trị giảm" type="number" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })} required />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input label="Đơn tối thiểu (VNĐ)" type="number" value={form.minOrderValue} onChange={(e) => setForm({ ...form, minOrderValue: Number(e.target.value) })} />
            <Input label="Giới hạn số lượt" type="number" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: Number(e.target.value) })} />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Hủy</Button>
            <Button type="submit">Lưu mã giảm giá</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default CouponManagement;
