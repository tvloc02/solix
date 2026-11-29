const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderCode: { type: String, required: true, unique: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  customerInfo: {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    note: { type: String, default: '' }
  },
  items: [
    {
      product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      productName: { type: String, required: true },
      productImage: { type: String, default: '' },
      variantName: { type: String, default: '' },
      price: { type: Number, required: true },
      quantity: { type: Number, required: true }
    }
  ],
  totalAmount: { type: Number, required: true },
  discountAmount: { type: Number, default: 0 },
  deliveryFee: { type: Number, default: 15000 },
  finalAmount: { type: Number, required: true },
  paymentMethod: { type: String, enum: ['COD', 'BANKING', 'MOMO'], default: 'COD' },
  paymentStatus: { type: String, enum: ['unpaid', 'paid', 'refunded'], default: 'unpaid' },
  orderStatus: {
    type: String,
    enum: ['pending', 'confirmed', 'preparing', 'delivering', 'completed', 'cancelled'],
    default: 'pending'
  },
  assignedStaff: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  couponCode: { type: String, default: '' },
  timeline: [
    {
      status: { type: String },
      updatedBy: { type: String },
      timestamp: { type: Date, default: Date.now },
      note: { type: String }
    }
  ]
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
