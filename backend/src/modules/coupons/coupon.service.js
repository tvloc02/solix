const Coupon = require('../../models/Coupon');

module.exports = {
  list: async () => await Coupon.find().sort({ createdAt: -1 }),

  checkCoupon: async (code, orderAmount = 0) => {
    const coupon = await Coupon.findOne({ code: code.toUpperCase(), isActive: true });
    if (!coupon) throw new Error('Mã giảm giá không tồn tại hoặc đã hết hạn.');
    if (coupon.validTo && new Date() > new Date(coupon.validTo)) throw new Error('Mã giảm giá đã quá hạn sử dụng.');
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) throw new Error('Mã giảm giá đã hết lượt sử dụng.');
    if (orderAmount < coupon.minOrderValue) throw new Error(`Đơn hàng phải đạt tối thiểu ${coupon.minOrderValue.toLocaleString('vi-VN')} đ để dùng mã.`);

    let discount = 0;
    if (coupon.discountType === 'percentage') {
      discount = Math.round((orderAmount * coupon.discountValue) / 100);
      if (coupon.maxDiscount > 0 && discount > coupon.maxDiscount) discount = coupon.maxDiscount;
    } else {
      discount = coupon.discountValue;
    }
    return { coupon, discountAmount: discount };
  },

  create: async (data) => {
    data.code = data.code.toUpperCase().trim();
    return await Coupon.create(data);
  },

  update: async (id, data) => {
    if (data.code) data.code = data.code.toUpperCase().trim();
    return await Coupon.findByIdAndUpdate(id, data, { new: true });
  },

  delete: async (id) => await Coupon.findByIdAndDelete(id)
};
