const mongoose = require('mongoose');

const purchaseOrderSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
  items: [
    {
      product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      productName: { type: String, required: true },
      quantity: { type: Number, required: true },
      costPrice: { type: Number, required: true },
      subtotal: { type: Number, required: true }
    }
  ],
  totalCost: { type: Number, required: true },
  status: { type: String, enum: ['draft', 'ordered', 'received', 'cancelled'], default: 'draft' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  receivedAt: { type: Date },
  note: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('PurchaseOrder', purchaseOrderSchema);
