const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema({
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true },
  sender: { type: String, enum: ['customer', 'staff', 'bot'], required: true },
  senderUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  text: { type: String, required: true },
  isAiGenerated: { type: Boolean, default: false },
  suggestions: [{ type: String }]
}, { timestamps: true });

module.exports = mongoose.model('ChatMessage', chatMessageSchema);
