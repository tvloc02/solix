const Cart = require('../../models/Cart');
const Product = require('../../models/Product');

module.exports = {
  getCart: async (userId) => {
    let cart = await Cart.findOne({ user: userId }).populate('items.product');
    if (!cart) {
      cart = await Cart.create({ user: userId, items: [] });
    }
    return cart;
  },

  addToCart: async (userId, { productId, quantity = 1, variantName = 'Tiêu chuẩn', note = '' }) => {
    const product = await Product.findById(productId);
    if (!product) throw new Error('Không tìm thấy sản phẩm.');

    let cart = await Cart.findOne({ user: userId });
    if (!cart) {
      cart = await Cart.create({ user: userId, items: [] });
    }

    const itemIndex = cart.items.findIndex(
      (item) => item.product.toString() === productId && item.variantName === variantName
    );

    if (itemIndex > -1) {
      cart.items[itemIndex].quantity += Number(quantity);
      if (note) cart.items[itemIndex].note = note;
    } else {
      cart.items.push({
        product: productId,
        variantName,
        quantity: Number(quantity),
        price: product.price,
        note
      });
    }

    await cart.save();
    return await Cart.findById(cart._id).populate('items.product');
  },

  updateItemQuantity: async (userId, { itemId, quantity }) => {
    const cart = await Cart.findOne({ user: userId });
    if (!cart) throw new Error('Giỏ hàng trống.');

    const item = cart.items.id(itemId);
    if (!item) throw new Error('Món ăn không tồn tại trong giỏ.');

    if (quantity <= 0) {
      item.deleteOne();
    } else {
      item.quantity = quantity;
    }

    await cart.save();
    return await Cart.findById(cart._id).populate('items.product');
  },

  removeItem: async (userId, itemId) => {
    const cart = await Cart.findOne({ user: userId });
    if (!cart) throw new Error('Giỏ hàng trống.');
    cart.items.pull({ _id: itemId });
    await cart.save();
    return await Cart.findById(cart._id).populate('items.product');
  },

  clearCart: async (userId) => {
    const cart = await Cart.findOne({ user: userId });
    if (cart) {
      cart.items = [];
      await cart.save();
    }
    return { success: true };
  }
};
