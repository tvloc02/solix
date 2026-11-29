const Product = require('../../models/Product');
const Inventory = require('../../models/Inventory');
const { getPagination, formatPaginatedResponse } = require('../../utils/pagination');

module.exports = {
  list: async ({ page, limit, category, search, isFeatured, isAvailable, minPrice, maxPrice, sort }) => {
    const { page: p, limit: l, skip } = getPagination(page, limit || 20);
    const filter = {};
    if (category) filter.category = category;
    if (isFeatured !== undefined) filter.isFeatured = isFeatured === 'true' || isFeatured === true;
    if (isAvailable !== undefined) filter.isAvailable = isAvailable === 'true' || isAvailable === true;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    let sortOptions = { createdAt: -1 };
    if (sort === 'price-asc') sortOptions = { price: 1 };
    if (sort === 'price-desc') sortOptions = { price: -1 };
    if (sort === 'rating') sortOptions = { rating: -1 };
    if (sort === 'popular') sortOptions = { reviewsCount: -1 };

    const [items, total] = await Promise.all([
      Product.find(filter).populate('category', 'name slug').sort(sortOptions).skip(skip).limit(l),
      Product.countDocuments(filter)
    ]);

    return formatPaginatedResponse(items, total, p, l);
  },

  getBySlug: async (slug) => {
    const product = await Product.findOne({ slug }).populate('category', 'name slug');
    if (!product) throw new Error('Không tìm thấy món ăn.');
    return product;
  },

  getById: async (id) => {
    const product = await Product.findById(id).populate('category', 'name slug');
    if (!product) throw new Error('Không tìm thấy món ăn.');
    return product;
  },

  create: async (data) => {
    if (!data.slug) {
      data.slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now().toString().slice(-4);
    }
    const product = await Product.create(data);
    await Inventory.create({
      product: product._id,
      currentStock: data.stock || 100,
      minStockLevel: 10,
      maxStockLevel: 500,
      unit: 'phần'
    });
    return product;
  },

  update: async (id, data) => {
    const product = await Product.findByIdAndUpdate(id, data, { new: true }).populate('category', 'name slug');
    if (data.stock !== undefined) {
      await Inventory.findOneAndUpdate({ product: id }, { currentStock: data.stock });
    }
    return product;
  },

  delete: async (id) => {
    await Product.findByIdAndDelete(id);
    await Inventory.findOneAndDelete({ product: id });
    return { success: true };
  }
};
