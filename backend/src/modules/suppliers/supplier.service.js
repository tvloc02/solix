const Supplier = require('../../models/Supplier');

module.exports = {
  list: async () => await Supplier.find().sort({ createdAt: -1 }),
  create: async (data) => await Supplier.create(data),
  update: async (id, data) => await Supplier.findByIdAndUpdate(id, data, { new: true }),
  delete: async (id) => await Supplier.findByIdAndDelete(id)
};
