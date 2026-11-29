const mongoose = require('mongoose');

const productVariantSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true }, // e.g. Size M, Size L, Thêm Phô Mai
  priceModifier: { type: Number, default: 0 },
  sku: { type: String, default: '' },
  stock: { type: Number, default: 100 }
}, { timestamps: true });

module.exports = mongoose.model('ProductVariant', productVariantSchema);
