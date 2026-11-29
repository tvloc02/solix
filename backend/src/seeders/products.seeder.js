const Product = require('../models/Product');
const ProductVariant = require('../models/ProductVariant');
const Inventory = require('../models/Inventory');

const seedProducts = async (categories) => {
  console.log('[Seeder] Khởi tạo các sản phẩm quà tặng, quà Tết, tất niên...');
  if (!categories || categories.length === 0) return;

  const catMap = {};
  categories.forEach(c => { catMap[c.slug] = c._id; });

  const productsList = [
    {
      name: 'Giỏ Quà Tết Vạn Sự Như Ý (Vang Pháp & Bánh Thượng Hạng)',
      slug: 'gio-qua-tet-van-su-nhu-y',
      category: catMap['gio-qua-tet-cao-cap'],
      price: 1250000,
      originalPrice: 1450000,
      description: 'Giỏ mây đan thủ công phủ nơ gấm bordeaux, gồm 1 chai vang Pháp Bordeaux cao cấp, hộp bánh quy bơ Đan Mạch, hạnh nhân Mỹ rang bơ và trà Shan tuyết cổ thụ.',
      images: [
        'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=700&q=80'
      ],
      isFeatured: true,
      rating: 4.9,
      reviewsCount: 148,
      stock: 85,
      preparationTime: 'Đóng gói sẵn'
    },
    {
      name: 'Giỏ Quà Tết Hoàng Gia Phú Quý Thịnh Vượng',
      slug: 'gio-qua-tet-hoang-gia-phu-quy',
      category: catMap['gio-qua-tet-cao-cap'],
      price: 2450000,
      originalPrice: 2850000,
      description: 'Giỏ quà thượng lưu gồm Rượu Vang Ý Negroamaro, Tổ yến chưng sẵn Đông trùng hạ thảo, hạt Macca nứt vỏ Úc và Socola Bỉ nhập khẩu.',
      images: [
        'https://images.unsplash.com/photo-1513297887119-d46091b24bfa?auto=format&fit=crop&w=700&q=80'
      ],
      isFeatured: true,
      rating: 5.0,
      reviewsCount: 92,
      stock: 50,
      preparationTime: 'Đóng gói sẵn'
    },
    {
      name: 'Hộp Quà Tất Niên Doanh Nghiệp Tri Ân Gắn Kết',
      slug: 'hop-qua-tat-nien-doanh-nghiep-tri-an',
      category: catMap['hop-qua-tat-nien-doanh-nghiep'],
      price: 890000,
      originalPrice: 1050000,
      description: 'Hộp quà bìa cứng vân gỗ cao cấp dập nhũ kim vàng, set 4 hũ thủy tinh: Hạt óc chó Mỹ, hạt điều rang củi, nho khô Chile và mứt gừng Huế truyền thống.',
      images: [
        'https://images.unsplash.com/photo-1512909006721-3d6018887383?auto=format&fit=crop&w=700&q=80'
      ],
      isFeatured: true,
      rating: 4.8,
      reviewsCount: 110,
      stock: 150,
      preparationTime: 'Hỗ trợ in logo'
    },
    {
      name: 'Hộp Quà Gỗ Tất Niên VIP Khởi Sắc Vinh Hoa',
      slug: 'hop-qua-go-tat-nien-vip-khoi-sac',
      category: catMap['hop-qua-tat-nien-doanh-nghiep'],
      price: 1850000,
      originalPrice: 2150000,
      description: 'Hộp gỗ thông khắc laser tinh xảo lót nhung đỏ, kèm bộ dao mở rượu chuyên dụng, 1 chai Vang Chile Cabernet Sauvignon và bộ trà dưỡng nhan.',
      images: [
        'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=700&q=80'
      ],
      isFeatured: true,
      rating: 4.9,
      reviewsCount: 76,
      stock: 65,
      preparationTime: 'Hỗ trợ in logo'
    },
    {
      name: 'Bộ Đôi Rượu Vang Đỏ Bordeaux & Trà Cổ Thụ Thượng Hạng',
      slug: 'bo-doi-ruou-vang-bordeaux-va-tra-co-thu',
      category: catMap['ruou-vang-tra-thuong-hang'],
      price: 1390000,
      originalPrice: 1650000,
      description: 'Hộp da cao cấp đôi khóa đồng sang trọng chứa 2 chai vang đỏ Bordeaux niên vụ 2020 hảo hạng và 1 búp trà Shan tuyết 200 năm tuổi.',
      images: [
        'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=700&q=80'
      ],
      isFeatured: true,
      rating: 4.9,
      reviewsCount: 65,
      stock: 90,
      preparationTime: 'Kèm túi xách da'
    },
    {
      name: 'Set Vang Nổ Rượu Champagne Chúc Mừng Năm Mới',
      slug: 'set-vang-no-champagne-chuc-mung-nam-moi',
      category: catMap['ruou-vang-tra-thuong-hang'],
      price: 990000,
      originalPrice: 1200000,
      description: 'Chai Champagne nổ khai tiệc tất niên tưng bừng, kèm 2 ly pha lê cao cấp mạ viền vàng óng ánh đón tài lộc đầu xuân.',
      images: [
        'https://images.unsplash.com/photo-1543257580-7269da773bf5?auto=format&fit=crop&w=700&q=80'
      ],
      isFeatured: false,
      rating: 4.7,
      reviewsCount: 43,
      stock: 70,
      preparationTime: 'Hộp cứng sang trọng'
    },
    {
      name: 'Hộp Quà Yến Sào Khánh Hòa Tinh Chế Bát Vị',
      slug: 'hop-qua-yen-sao-khanh-hoa-tinh-che',
      category: catMap['yen-sao-dong-trung-ha-thao'],
      price: 2890000,
      originalPrice: 3300000,
      description: 'Tổ yến đảo thiên nhiên Khánh Hòa 50g đã làm sạch lông, kèm đường phèn Quảng Ngãi, táo đỏ Tân Cương và hạt sen Tây Hồ.',
      images: [
        'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=700&q=80'
      ],
      isFeatured: true,
      rating: 5.0,
      reviewsCount: 135,
      stock: 45,
      preparationTime: 'Hộp gấm thêu rồng'
    },
    {
      name: 'Set Quà Sức Khỏe Đông Trùng Hạ Thảo & Nhân Sâm Hàn Quốc',
      slug: 'set-qua-dong-trung-ha-thao-nhan-sam',
      category: catMap['yen-sao-dong-trung-ha-thao'],
      price: 3650000,
      originalPrice: 4200000,
      description: 'Món quà đại bổ dành cho bố mẹ, cấp trên và đối tác: 1 hộp Đông trùng hạ thảo sinh khối khô nguyên con và cao Hồng sâm 6 năm tuổi Cheong Kwan Jang.',
      images: [
        'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=700&q=80'
      ],
      isFeatured: true,
      rating: 4.9,
      reviewsCount: 88,
      stock: 35,
      preparationTime: 'Hộp sơn mài đỏ'
    },
    {
      name: 'Hộp Quà Hạt Dinh Dưỡng Cao Cấp Ngũ Phúc Lâm Môn',
      slug: 'hop-qua-hat-dinh-duong-ngu-phuc',
      category: catMap['hat-dinh-duong-mut-tet'],
      price: 650000,
      originalPrice: 780000,
      description: 'Set 5 hũ thủy tinh nắp thiếc vàng: Hạt Macca nứt vỏ, Hạnh nhân rang bơ, Hạt dẻ cười Mỹ, Hạt điều vỏ lụa và Nam việt quất sấy nguyên quả.',
      images: [
        'https://images.unsplash.com/photo-1508057198894-247b23fe5ade?auto=format&fit=crop&w=700&q=80'
      ],
      isFeatured: true,
      rating: 4.8,
      reviewsCount: 165,
      stock: 120,
      preparationTime: 'Kèm túi quà cao cấp'
    },
    {
      name: 'Khay Mứt Tết Bằng Sứ Men Lam Cao Cấp & Mứt Trái Cây Thượng Hạng',
      slug: 'khay-mut-tet-su-men-lam',
      category: catMap['hat-dinh-duong-mut-tet'],
      price: 790000,
      originalPrice: 920000,
      description: 'Khay gốm sứ Bát Tràng tráng men cao cấp kèm nắp đậy tinh xảo, chứa 6 vị mứt đặc sản: Mứt sen trần, mứt quất hồng bì, mứt dừa non Bến Tre và gừng dẻo.',
      images: [
        'https://images.unsplash.com/photo-1568290747976-791728e7fd6b?auto=format&fit=crop&w=700&q=80'
      ],
      isFeatured: false,
      rating: 4.7,
      reviewsCount: 72,
      stock: 80,
      preparationTime: 'Đóng gói bọt khí an toàn'
    },
    {
      name: 'Set Quà Phong Thủy Tài Lộc Mã Đáo Thành Công',
      slug: 'set-qua-phong-thuy-tai-loc-ma-dao',
      category: catMap['set-qua-phong-thuy-tai-loc'],
      price: 2190000,
      originalPrice: 2590000,
      description: 'Bộ quà gồm linh vật biểu trưng Tài Lộc mạ vàng 24K, Trầm hương tự nhiên đốt thư giãn đón năm mới và 1 chai Rượu mơ vảy vàng Nhật Bản.',
      images: [
        'https://images.unsplash.com/photo-1606800052052-a08af7148866?auto=format&fit=crop&w=700&q=80'
      ],
      isFeatured: true,
      rating: 5.0,
      reviewsCount: 54,
      stock: 40,
      preparationTime: 'Hộp nhung đỏ hoàng cung'
    },
    {
      name: 'Set Hộp Quà Tết An Khang Cát Tường (Bánh Mứt & Vang Chile)',
      slug: 'set-hop-qua-tet-an-khang-cat-tuong',
      category: catMap['set-qua-phong-thuy-tai-loc'],
      price: 1150000,
      originalPrice: 1350000,
      description: 'Mẫu hộp 2 tầng rút kéo sang trọng: Tầng trên chai vang Chile Montes Alpha, tầng dưới là 4 vị trà và hạt dinh dưỡng ngũ sắc mừng xuân mới.',
      images: [
        'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=700&q=80'
      ],
      isFeatured: true,
      rating: 4.9,
      reviewsCount: 119,
      stock: 95,
      preparationTime: 'Hộp 2 tầng kéo độc đáo'
    }
  ];

  for (const item of productsList) {
    const existing = await Product.findOne({ slug: item.slug });
    let productDoc;
    if (!existing) {
      productDoc = await Product.create(item);
    } else {
      productDoc = await Product.findOneAndUpdate({ slug: item.slug }, item, { new: true });
    }

    // Default variant
    await ProductVariant.findOneAndUpdate(
      { product: productDoc._id, name: 'Set Tiêu Chuẩn' },
      {
        product: productDoc._id,
        name: 'Set Tiêu Chuẩn',
        sku: `SLX-GIFT-${productDoc.slug.toUpperCase().slice(0, 10)}`,
        priceModifier: 0,
        stock: productDoc.stock
      },
      { upsert: true, new: true }
    );

    // Default inventory
    await Inventory.findOneAndUpdate(
      { product: productDoc._id },
      {
        product: productDoc._id,
        currentStock: productDoc.stock,
        reservedStock: 0,
        availableStock: productDoc.stock,
        lowStockAlert: 10
      },
      { upsert: true, new: true }
    );
  }

  console.log(`[Seeder] Hoàn tất nạp ${productsList.length} sản phẩm quà tặng cao cấp.`);
};

module.exports = seedProducts;
