const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  sessionId: { type: String, default: '' },
  customerName: { type: String, default: 'Khách hàng' },
  status: { type: String, enum: ['open', 'in_progress', 'closed'], default: 'open' },
  assignedStaff: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  lastMessage: { type: String, default: '' },
  unreadCount: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Conversation', conversationSchema);
