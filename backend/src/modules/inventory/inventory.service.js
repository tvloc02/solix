const Inventory = require('../../models/Inventory');
const InventoryTransaction = require('../../models/InventoryTransaction');
const Product = require('../../models/Product');
const { logAction } = require('../../middleware/auditLogger');

module.exports = {
  getInventoryList: async () => {
    return await Inventory.find().populate('product').sort({ currentStock: 1 });
  },

  updateStock: async (productId, { type, quantity, note }, req) => {
    const inv = await Inventory.findOne({ product: productId });
    if (!inv) throw new Error('Không tìm thấy mục kho cho sản phẩm này.');

    const prevStock = inv.currentStock;
    let newStock = prevStock;

    if (type === 'IN') newStock += Number(quantity);
    else if (type === 'OUT') newStock = Math.max(0, prevStock - Number(quantity));
    else if (type === 'ADJUST') newStock = Number(quantity);

    inv.currentStock = newStock;
    inv.lastRestockedAt = new Date();
    await inv.save();

    await Product.findByIdAndUpdate(productId, { stock: newStock });

    const trans = await InventoryTransaction.create({
      product: productId,
      type,
      quantity: Number(quantity),
      previousStock: prevStock,
      newStock,
      referenceType: 'MANUAL_UPDATE',
      createdBy: req.user ? req.user._id : null,
      note: note || ''
    });

    await logAction(req.user ? req.user._id : null, 'UPDATE_INVENTORY', 'inventory', `Cập nhật tồn kho sản phẩm ID: ${productId} (${prevStock} -> ${newStock})`, req);
    return { inventory: inv, transaction: trans };
  },

  getTransactions: async (productId) => {
    const filter = productId ? { product: productId } : {};
    return await InventoryTransaction.find(filter)
      .populate('product', 'name images price')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(50);
  }
};
