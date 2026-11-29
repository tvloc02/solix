const Category = require('../../models/Category');

const generateSlug = (text) => {
  if (!text) return '';
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};

module.exports = {
  list: async () => {
    return await Category.find()
      .populate('parentId', 'name slug icon')
      .sort({ sortOrder: 1, createdAt: 1 });
  },
  create: async (data) => {
    if (!data.slug || data.slug.trim() === '') {
      data.slug = generateSlug(data.name);
    }
    const existing = await Category.findOne({ slug: data.slug });
    if (existing) {
      data.slug = `${data.slug}-${Date.now().toString().slice(-4)}`;
    }
    if (data.parentId === '' || data.parentId === 'none') {
      data.parentId = null;
    }
    return await Category.create(data);
  },
  update: async (id, data) => {
    if (data.parentId === '' || data.parentId === 'none') {
      data.parentId = null;
    }
    return await Category.findByIdAndUpdate(id, data, { new: true });
  },
  delete: async (id) => {
    await Category.deleteMany({ parentId: id });
    return await Category.findByIdAndDelete(id);
  }
};
