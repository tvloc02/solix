const tools = require('./chatbot.tools');

module.exports = {
  generateReply: async (userMessage) => {
    const text = userMessage.toLowerCase().trim();

    // 1. Kiểm tra tra cứu đơn hàng: SLX-xxx hoặc 'đơn hàng', 'mã đơn'
    const codeMatch = userMessage.match(/SLX-[0-9]{6}-[0-9]{4}/i);
    if (codeMatch) {
      const code = codeMatch[0].toUpperCase();
      const order = await tools.checkOrderStatus(code);
      if (order) {
        const statusMap = {
          pending: 'Đang chờ xác nhận',
          confirmed: 'Đã xác nhận',
          preparing: 'Bếp đang chế biến',
          delivering: 'Shipper đang giao tới bạn',
          completed: 'Đã giao thành công',
          cancelled: 'Đã hủy'
        };
        return {
          reply: `Đơn hàng **#${order.orderCode}** của bạn hiện đang ở trạng thái: **${statusMap[order.orderStatus] || order.orderStatus}**.\nTổng tiền: **${order.finalAmount.toLocaleString('vi-VN')} đ**.\nMón ăn đang được chăm chút cẩn thận, shipper sẽ liên hệ bạn ngay nhé!`,
          suggestions: ['Xem giỏ hàng', 'Khám phá món hot', 'Gặp nhân viên']
        };
      } else {
        return {
          reply: `Dạ Solix không tìm thấy đơn hàng với mã **${code}**. Bạn vui lòng kiểm tra lại mã đơn trong mục Lịch sử đơn hàng nhé!`,
          suggestions: ['Xem lịch sử đơn', 'Thực đơn hôm nay']
        };
      }
    }

    // 2. Gợi ý gà rán
    if (text.includes('gà') || text.includes('gà rán') || text.includes('giòn')) {
      const foods = await tools.findFoodByKeyword('gà');
      const foodNames = foods.map(f => `🍗 **${f.name}** - ${f.price.toLocaleString('vi-VN')}đ`).join('\n');
      return {
        reply: `Dạ Solix có món gà rán giòn rụm tẩm sốt cực kỳ nổi tiếng:\n${foodNames || '🍗 Gà Rán Sốt Cay Solix Special (79.000đ)'}\nBạn muốn thêm vào giỏ hàng ngay không ạ?`,
        suggestions: ['Gà Rán Sốt Cay', 'Combo Tiệc Tùng', 'Món Pizza']
      };
    }

    // 3. Gợi ý Pizza / Burger
    if (text.includes('pizza') || text.includes('burger') || text.includes('bánh mì')) {
      return {
        reply: `🍕 Pizza và Burger của Solix là best-seller đấy ạ! Đậm vị phô mai kéo sợi thơm lừng:\n- **Burger Bò Úc Phô Mai Double Cheese** (89.000đ)\n- **Pizza Hải Sản Pesto Viền Phô Mai** (219.000đ)\nBạn có muốn Solix gửi thêm mã giảm giá để đặt ngay không?`,
        suggestions: ['Lấy mã giảm giá', 'Menu đồ uống', 'Đặt hàng ngay']
      };
    }

    // 4. Mã giảm giá / Khuyến mãi
    if (text.includes('khuyến mãi') || text.includes('mã giảm') || text.includes('voucher') || text.includes('sale') || text.includes('coupon')) {
      return {
        reply: `🎁 Các mã ưu đãi độc quyền hôm nay tại Solix:\n- **SOLIX50**: Giảm 50% (tối đa 50k) cho đơn từ 100k\n- **FREESHIP**: Miễn phí ship cho đơn từ 150k\n- **WELCOME20**: Giảm ngay 20k cho khách hàng mới\nNhớ nhập mã ở bước thanh toán bạn nhé!`,
        suggestions: ['Xem thực đơn', 'Gà rán sốt cay', 'Kiểm tra giỏ hàng']
      };
    }

    // 5. Trà sữa & Nước
    if (text.includes('trà sữa') || text.includes('nước') || text.includes('uống') || text.includes('đào')) {
      return {
        reply: `🥤 Thức uống thanh mát xua tan cơn khát:\n- **Trà Sữa Oolong Nướng Trân Châu Đường Đen** (45.000đ)\n- **Trà Đào Cam Sả Tươi Mát** (42.000đ)\nTrân châu dẻo thơm nấu mới mỗi ngày đó ạ!`,
        suggestions: ['Đặt trà sữa', 'Xem đồ ăn vặt', 'Mã freeship']
      };
    }

    // 6. Chào hỏi & Mặc định
    return {
      reply: `Xin chào! Em là Solix AI Bot 🤖. Em có thể giúp bạn chọn món ăn nhanh, gợi ý combo ưu đãi, hoặc kiểm tra tiến độ giao hàng.\nBạn đang thèm món gì hôm nay (Gà rán, Pizza, Burger, Trà sữa)?`,
      suggestions: ['Gà rán sốt cay', 'Pizza thượng hạng', 'Mã giảm giá hot', 'Tra cứu đơn hàng']
    };
  }
};
