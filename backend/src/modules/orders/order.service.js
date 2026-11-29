const Order = require('../../models/Order');
const Product = require('../../models/Product');
const Coupon = require('../../models/Coupon');
const Inventory = require('../../models/Inventory');
const generateOrderCode = require('../../utils/generateOrderCode');
const { getPagination, formatPaginatedResponse } = require('../../utils/pagination');
const { logAction } = require('../../middleware/auditLogger');
const notificationService = require('../../services/notification.service');

module.exports = {
  createOrder: async (userId, data, req) => {
    const { customerInfo, items, paymentMethod = 'COD', couponCode } = data;
    let totalAmount = 0;

    const formattedItems = [];
    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product) throw new Error(`Món ăn không tồn tại.`);
      const price = product.price;
      const subtotal = price * item.quantity;
      totalAmount += subtotal;

      formattedItems.push({
        product: product._id,
        productName: product.name,
        productImage: product.images && product.images[0] ? product.images[0] : '',
        variantName: item.variantName || 'Tiêu chuẩn',
        price,
        quantity: item.quantity
      });

      // Giảm stock
      await Product.findByIdAndUpdate(product._id, { $inc: { stock: -item.quantity } });
      await Inventory.findOneAndUpdate({ product: product._id }, { $inc: { currentStock: -item.quantity } });
    }

    let discountAmount = 0;
    if (couponCode) {
      const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), isActive: true });
      if (coupon) {
        if (coupon.discountType === 'percentage') {
          discountAmount = Math.round((totalAmount * coupon.discountValue) / 100);
          if (coupon.maxDiscount > 0 && discountAmount > coupon.maxDiscount) {
            discountAmount = coupon.maxDiscount;
          }
        } else {
          discountAmount = coupon.discountValue;
        }
        await Coupon.findByIdAndUpdate(coupon._id, { $inc: { usedCount: 1 } });
      }
    }

    const deliveryFee = totalAmount >= 200000 ? 0 : 15000;
    const finalAmount = Math.max(0, totalAmount - discountAmount + deliveryFee);
    const orderCode = generateOrderCode();

    const order = await Order.create({
      orderCode,
      customer: userId || null,
      customerInfo,
      items: formattedItems,
      totalAmount,
      discountAmount,
      deliveryFee,
      finalAmount,
      paymentMethod,
      paymentStatus: paymentMethod === 'COD' ? 'unpaid' : 'paid',
      orderStatus: 'pending',
      couponCode: couponCode || '',
      timeline: [
        {
          status: 'pending',
          updatedBy: customerInfo.fullName,
          note: 'Đơn hàng mới được tạo thành công'
        }
      ]
    });

    await logAction(userId, 'CREATE_ORDER', 'orders', `Đơn hàng mới #${orderCode} - Tổng tiền: ${finalAmount}đ`, req);

    // Notify manager & staff
    await notificationService.createNotification({
      recipientRole: 'staff',
      title: 'Đơn hàng mới cần xử lý!',
      message: `Đơn hàng #${orderCode} vừa được đặt bởi ${customerInfo.fullName} (${finalAmount.toLocaleString('vi-VN')} đ)`,
      type: 'order',
      data: { orderId: order._id, orderCode }
    });

    return order;
  },

  listOrders: async ({ page, limit, status, staffId, customerId, search }) => {
    const { page: p, limit: l, skip } = getPagination(page, limit || 15);
    const filter = {};
    if (status) filter.orderStatus = status;
    if (staffId) filter.assignedStaff = staffId;
    if (customerId) filter.customer = customerId;
    if (search) {
      filter.$or = [
        { orderCode: { $regex: search, $options: 'i' } },
        { 'customerInfo.phone': { $regex: search, $options: 'i' } },
        { 'customerInfo.fullName': { $regex: search, $options: 'i' } }
      ];
    }

    const [items, total] = await Promise.all([
      Order.find(filter)
        .populate('assignedStaff', 'name email phone avatar')
        .populate('customer', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(l),
      Order.countDocuments(filter)
    ]);

    return formatPaginatedResponse(items, total, p, l);
  },

  getOrderById: async (id) => {
    const order = await Order.findById(id)
      .populate('assignedStaff', 'name email phone')
      .populate('customer', 'name email phone');
    if (!order) throw new Error('Không tìm thấy đơn hàng.');
    return order;
  },

  getOrderByCode: async (orderCode) => {
    const order = await Order.findOne({ orderCode })
      .populate('assignedStaff', 'name email phone');
    if (!order) throw new Error('Không tìm thấy đơn hàng.');
    return order;
  },

  updateStatus: async (id, { status, note, staffId }, req) => {
    const order = await Order.findById(id);
    if (!order) throw new Error('Không tìm thấy đơn hàng.');

    order.orderStatus = status;
    if (status === 'completed' && order.paymentMethod === 'COD') {
      order.paymentStatus = 'paid';
    }
    if (staffId) {
      order.assignedStaff = staffId;
    }

    order.timeline.push({
      status,
      updatedBy: req.user ? req.user.name : 'Nhân viên',
      note: note || `Cập nhật trạng thái thành: ${status}`
    });

    await order.save();
    await logAction(req.user ? req.user._id : null, 'UPDATE_ORDER_STATUS', 'orders', `Đơn #${order.orderCode} sang trạng thái ${status}`, req);

    return order;
  },

  assignStaff: async (orderId, staffId, req) => {
    const order = await Order.findByIdAndUpdate(
      orderId,
      {
        assignedStaff: staffId,
        $push: {
          timeline: {
            status: order.orderStatus,
            updatedBy: req.user.name,
            note: 'Phân công nhân viên xử lý đơn'
          }
        }
      },
      { new: true }
    ).populate('assignedStaff', 'name email phone');
    return order;
  }
};
