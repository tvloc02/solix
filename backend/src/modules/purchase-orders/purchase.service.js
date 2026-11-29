const PurchaseOrder = require('../../models/PurchaseOrder');
const Inventory = require('../../models/Inventory');
const Product = require('../../models/Product');

module.exports = {
  list: async () => {
    return await PurchaseOrder.find()
      .populate('supplier', 'name phone email')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });
  },

  create: async (data, req) => {
    const code = `PO-${Date.now().toString().slice(-6)}`;
    const totalCost = data.items.reduce((sum, item) => sum + (item.quantity * item.costPrice), 0);
    return await PurchaseOrder.create({
      code,
      supplier: data.supplier,
      items: data.items,
      totalCost,
      status: data.status || 'draft',
      createdBy: req.user ? req.user._id : null,
      note: data.note || ''
    });
  },

  receiveOrder: async (id, req) => {
    const po = await PurchaseOrder.findById(id);
    if (!po) throw new Error('Không tìm thấy phiếu nhập.');
    if (po.status === 'received') throw new Error('Phiếu này đã được nhập kho trước đó.');

    po.status = 'received';
    po.receivedAt = new Date();
    await po.save();

    for (const item of po.items) {
      if (item.product) {
        await Inventory.findOneAndUpdate({ product: item.product }, { $inc: { currentStock: item.quantity } });
        await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
      }
    }
    return po;
  }
};
