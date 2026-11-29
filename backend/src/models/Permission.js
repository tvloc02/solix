const mongoose = require('mongoose');

const permissionSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  group: { type: String, required: true }, // users, products, orders, inventory, settings, reports
  description: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Permission', permissionSchema);
