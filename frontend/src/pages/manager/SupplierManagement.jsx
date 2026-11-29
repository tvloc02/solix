import React, { useState, useEffect } from 'react';
import { inventoryApi } from '../../api/inventory.api';
import ManagementTable from '../../components/management/ManagementTable';
import Loading from '../../components/common/Loading';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Plus } from 'lucide-react';

const SupplierManagement = () => {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', contactPerson: '', phone: '', email: '', address: '' });

  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const res = await inventoryApi.getSuppliers();
      setSuppliers(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await inventoryApi.createSupplier(form);
      setModalOpen(false);
      fetchSuppliers();
    } catch (err) {
      alert(err.message);
    }
  };

  const columns = [
    { header: 'Nhà cung cấp', accessor: 'name', render: (r) => <span className="font-bold text-white text-xs">{r.name}</span> },
    { header: 'Người liên hệ', accessor: 'contactPerson' },
    { header: 'Số điện thoại', accessor: 'phone', render: (r) => <span className="font-mono text-pink-400">{r.phone}</span> },
    { header: 'Email', accessor: 'email' },
    { header: 'Địa chỉ kho cung ứng', accessor: 'address' }
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Quản Lý Nhà Cung Cấp Thực Phẩm</h1>
          <p className="text-xs text-slate-400 mt-1">Các đối tác cung ứng thịt gà, bánh burger, phô mai và bao bì</p>
        </div>
        <Button onClick={() => setModalOpen(true)} icon={Plus} size="sm">
          Thêm nhà cung cấp
        </Button>
      </div>

      <div className="mgmt-card">
        {loading ? <Loading text="Đang tải nhà cung cấp..." /> : <ManagementTable columns={columns} data={suppliers} />}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Thêm đối tác cung ứng">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Tên công ty / Đơn vị cung cấp" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Input label="Người đại diện liên hệ" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} />
          <Input label="Số điện thoại" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Địa chỉ" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Hủy</Button>
            <Button type="submit">Lưu nhà cung cấp</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default SupplierManagement;
