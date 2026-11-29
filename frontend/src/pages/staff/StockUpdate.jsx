import React, { useState, useEffect } from 'react';
import { inventoryApi } from '../../api/inventory.api';
import ManagementTable from '../../components/management/ManagementTable';
import Loading from '../../components/common/Loading';
import { Plus, Minus } from 'lucide-react';

const StockUpdate = () => {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchStock = async () => {
    setLoading(true);
    try {
      const res = await inventoryApi.getList();
      setList(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStock();
  }, []);

  const adjustStock = async (productId, delta) => {
    const item = list.find(l => l.product?._id === productId);
    if (!item) return;
    const newQty = Math.max(0, item.currentStock + delta);
    try {
      await inventoryApi.updateStock(productId, { type: 'ADJUST', quantity: newQty, note: 'Nhân viên cập nhật trực tiếp tại bếp' });
      fetchStock();
    } catch (err) {
      alert(err.message);
    }
  };

  const columns = [
    {
      header: 'Món ăn',
      accessor: 'product',
      render: (r) => (
        <div className="flex items-center gap-3">
          <img src={r.product?.images && r.product.images[0] ? r.product.images[0] : ''} alt="" className="w-10 h-10 rounded-xl object-cover bg-slate-900 border border-white/10" />
          <span className="font-bold text-white text-xs">{r.product?.name}</span>
        </div>
      )
    },
    {
      header: 'Số lượng tồn tại quầy',
      accessor: 'currentStock',
      render: (r) => (
        <span className="font-mono font-bold text-sm text-pink-400">
          {r.currentStock} {r.unit || 'phần'}
        </span>
      )
    },
    {
      header: 'Điều chỉnh nhanh',
      accessor: '_id',
      render: (r) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => adjustStock(r.product?._id, -1)}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-white flex items-center justify-center font-bold"
            title="Trừ 1 phần"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => adjustStock(r.product?._id, +5)}
            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-emerald-400 font-bold text-xs"
            title="Thêm 5 phần"
          >
            +5
          </button>
          <button
            onClick={() => adjustStock(r.product?._id, +10)}
            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-emerald-400 font-bold text-xs"
            title="Thêm 10 phần"
          >
            +10
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-white">Cập Nhật Nhanh Tồn Món Tại Bếp</h1>
        <p className="text-xs text-slate-400 mt-1">Dành cho nhân viên cập nhật tức thời khi hết gà rán, khoai tây hoặc phô mai</p>
      </div>

      <div className="mgmt-card">
        {loading ? <Loading text="Đang kiểm tra tồn món..." /> : <ManagementTable columns={columns} data={list} />}
      </div>
    </div>
  );
};

export default StockUpdate;
