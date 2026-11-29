const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  recipientRole: { type: String, enum: ['admin', 'manager', 'staff', 'customer', 'all'] },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['order', 'system', 'inventory', 'chat'], default: 'system' },
  isRead: { type: Boolean, default: false },
  data: { type: Object, default: {} }
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
