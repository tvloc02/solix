import React, { useState, useEffect } from 'react';
import { inventoryApi } from '../../api/inventory.api';
import ManagementTable from '../../components/management/ManagementTable';
import Loading from '../../components/common/Loading';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { CheckCircle2 } from 'lucide-react';

const PurchaseOrderManagement = () => {
  const [poList, setPoList] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchPOs = async () => {
    setLoading(true);
    try {
      const res = await inventoryApi.getPurchaseOrders();
      setPoList(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPOs();
  }, []);

  const handleReceive = async (id) => {
    try {
      await inventoryApi.receivePurchaseOrder(id);
      fetchPOs();
    } catch (err) {
      alert(err.message);
    }
  };

  const columns = [
    { header: 'Mã phiếu nhập', accessor: 'code', render: (r) => <span className="font-mono font-bold text-pink-400">#{r.code}</span> },
    { header: 'Nhà cung cấp', accessor: 'supplier', render: (r) => r.supplier?.name },
    { header: 'Số loại hàng', accessor: 'items', render: (r) => `${r.items?.length || 0} loại` },
    { header: 'Tổng chi phí', accessor: 'totalCost', render: (r) => <span className="font-bold text-[#38bdf8]">{formatCurrency(r.totalCost)}</span> },
    {
      header: 'Trạng thái',
      accessor: 'status',
      render: (r) => r.status === 'received' ? <span className="badge badge-completed">Đã nhập kho</span> : <span className="badge badge-pending">Chờ nhập</span>
    },
    { header: 'Ngày lập phiếu', accessor: 'createdAt', render: (r) => formatDate(r.createdAt) },
    {
      header: 'Xác nhận kho',
      accessor: '_id',
      render: (r) => r.status !== 'received' && (
        <button
          onClick={() => handleReceive(r._id)}
          className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 text-xs font-semibold border border-emerald-500/30"
        >
          Nhập kho ngay
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-white">Quản Lý Phiếu Nhập Kho Thực Phẩm</h1>
        <p className="text-xs text-slate-400 mt-1">Theo dõi các đợt nhập nguyên liệu thịt, rau củ, nước uống từ nhà cung ứng</p>
      </div>

      <div className="mgmt-card">
        {loading ? <Loading text="Đang tải phiếu nhập..." /> : <ManagementTable columns={columns} data={poList} />}
      </div>
    </div>
  );
};

export default PurchaseOrderManagement;
