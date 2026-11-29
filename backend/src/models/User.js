const mongoose = require('mongoose');

const addressItemSchema = new mongoose.Schema({
  label: { type: String, default: 'Nhà riêng' },
  tag: { type: String, enum: ['home', 'office', 'other'], default: 'home' },
  recipientName: { type: String, required: true },
  phone: { type: String, required: true },
  province: { type: String, required: true },
  district: { type: String, required: true },
  ward: { type: String, default: '' },
  streetAddress: { type: String, required: true },
  note: { type: String, default: '' },
  isDefault: { type: Boolean, default: false }
}, { timestamps: true });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  username: { type: String, lowercase: true, trim: true, index: true },
  password: { type: String, required: true },
  phone: { type: String, default: '' },
  address: { type: String, default: '' },
  addresses: [addressItemSchema],
  role: { type: String, enum: ['admin', 'manager', 'staff', 'customer'], default: 'customer' },
  status: { type: String, enum: ['active', 'inactive', 'banned'], default: 'active' },
  avatar: { type: String, default: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80' },
  lastLogin: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
