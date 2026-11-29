import React, { useState, useEffect } from 'react';
import { inventoryApi } from '../../api/inventory.api';
import ManagementTable from '../../components/management/ManagementTable';
import Loading from '../../components/common/Loading';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Boxes, Plus, Minus, RefreshCw } from 'lucide-react';
import { formatDate } from '../../utils/formatDate';

const InventoryManagement = () => {
  const [inventoryList, setInventoryList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [type, setType] = useState('IN');
  const [quantity, setQuantity] = useState(10);
  const [note, setNote] = useState('');

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const res = await inventoryApi.getList();
      setInventoryList(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;
    try {
      await inventoryApi.updateStock(selectedProduct._id, { type, quantity, note });
      setModalOpen(false);
      fetchInventory();
    } catch (err) {
      alert(err.message);
    }
  };

  const columns = [
    {
      header: 'Thực phẩm / Món ăn',
      accessor: 'product',
      render: (r) => (
        <div className="flex items-center gap-3">
          <img src={r.product?.images && r.product.images[0] ? r.product.images[0] : ''} alt="" className="w-10 h-10 rounded-xl object-cover bg-slate-900 border border-white/10" />
          <div className="font-bold text-white text-xs">{r.product?.name}</div>
        </div>
      )
    },
    {
      header: 'Tồn kho hiện tại',
      accessor: 'currentStock',
      render: (r) => (
        <span className={`font-bold font-mono text-sm ${r.currentStock <= r.minStockLevel ? 'text-rose-400' : 'text-emerald-400'}`}>
          {r.currentStock} {r.unit || 'phần'}
        </span>
      )
    },
    { header: 'Ngưỡng tối thiểu', accessor: 'minStockLevel', render: (r) => <span className="font-mono text-xs text-slate-400">{r.minStockLevel} phần</span> },
    {
      header: 'Tình trạng',
      accessor: 'status',
      render: (r) => r.currentStock <= r.minStockLevel
        ? <span className="badge badge-cancelled">Cảnh báo: Sắp hết</span>
        : <span className="badge badge-completed">Đủ nguyên liệu</span>
    },
    {
      header: 'Cập nhật kho',
      accessor: '_id',
      render: (r) => (
        <button
          onClick={() => { setSelectedProduct(r.product); setModalOpen(true); }}
          className="px-3 py-1.5 rounded-xl bg-pink-600/20 hover:bg-pink-600/30 text-pink-400 text-xs font-semibold border border-pink-500/30"
        >
          Nhập / Xuất kho
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-white">Quản Lý Tồn Kho & Nguyên Liệu Món Ăn</h1>
        <p className="text-xs text-slate-400 mt-1">Giám sát số lượng tồn, cảnh báo hết món và điều chỉnh số lượng tồn kho</p>
      </div>

      <div className="mgmt-card">
        {loading ? <Loading text="Đang kiểm tra kho thực phẩm..." /> : <ManagementTable columns={columns} data={inventoryList} />}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={`Cập nhật kho: ${selectedProduct?.name}`}>
        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-1.5">Loại điều chỉnh</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setType('IN')}
                className={`py-2 rounded-xl text-xs font-bold border transition-all ${type === 'IN' ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-white/5 text-slate-400 border-white/10'}`}
              >
                + Nhập thêm
              </button>
              <button
                type="button"
                onClick={() => setType('OUT')}
                className={`py-2 rounded-xl text-xs font-bold border transition-all ${type === 'OUT' ? 'bg-rose-600 text-white border-rose-500' : 'bg-white/5 text-slate-400 border-white/10'}`}
              >
                - Xuất hao hụt
              </button>
              <button
                type="button"
                onClick={() => setType('ADJUST')}
                className={`py-2 rounded-xl text-xs font-bold border transition-all ${type === 'ADJUST' ? 'bg-blue-600 text-white border-blue-500' : 'bg-white/5 text-slate-400 border-white/10'}`}
              >
                = Sửa tồn thực
              </button>
            </div>
          </div>

          <Input label="Số lượng" type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
          <Input label="Lý do / Ghi chú" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nhập thêm hàng từ nhà cung cấp CP Group..." />

          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Hủy</Button>
            <Button type="submit">Lưu thay đổi kho</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default InventoryManagement;
