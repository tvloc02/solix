const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userName: { type: String, default: 'Hệ thống' },
  userRole: { type: String, default: 'system' },
  action: { type: String, required: true }, // CREATE, UPDATE, DELETE, LOGIN, STATUS_CHANGE
  module: { type: String, required: true }, // users, orders, products, inventory, settings
  details: { type: String, default: '' },
  ipAddress: { type: String, default: '127.0.0.1' }
}, { timestamps: true });

module.exports = mongoose.model('AuditLog', auditLogSchema);
