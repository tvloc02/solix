const Category = require('../models/Category');

const seedCategories = async () => {
  console.log('[Seeder] Khởi tạo danh mục quà tặng, quà Tết, tất niên...');
  const categories = [
    {
      name: 'Giỏ Quà Tết Cao Cấp',
      slug: 'gio-qua-tet-cao-cap',
      description: 'Giỏ quà tết sum vầy sang trọng phối rượu vang, hạt dinh dưỡng và trà thượng hạng.',
      image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=700&q=80',
      sortOrder: 1
    },
    {
      name: 'Hộp Quà Tất Niên Doanh Nghiệp',
      slug: 'hop-qua-tat-nien-doanh-nghiep',
      description: 'Hộp quà bọc gấm, sơn mài cao cấp in logo, thiết kế dành riêng cho đối tác và nhân viên.',
      image: 'https://images.unsplash.com/photo-1512909006721-3d6018887383?auto=format&fit=crop&w=700&q=80',
      sortOrder: 2
    },
    {
      name: 'Rượu Vang & Trà Thượng Hạng',
      slug: 'ruou-vang-tra-thuong-hang',
      description: 'Vang Pháp, Chile nhập khẩu chính hãng kết hợp Trà Cổ Thụ Shan Tuyết Tây Bắc.',
      image: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=700&q=80',
      sortOrder: 3
    },
    {
      name: 'Yến Sào & Sức Khỏe Vàng',
      slug: 'yen-sao-dong-trung-ha-thao',
      description: 'Yến sào Khánh Hòa tinh chế, Đông trùng hạ thảo Tây Tạng bồi bổ sức khỏe gia đình.',
      image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=700&q=80',
      sortOrder: 4
    },
    {
      name: 'Hạt Dinh Dưỡng & Mứt Tết',
      slug: 'hat-dinh-duong-mut-tet',
      description: 'Hạt macca Úc, hạt điều Bình Phước, hạnh nhân Mỹ và mứt ngũ quả sấy dẻo tự nhiên.',
      image: 'https://images.unsplash.com/photo-1508057198894-247b23fe5ade?auto=format&fit=crop&w=700&q=80',
      sortOrder: 5
    },
    {
      name: 'Set Quà Phong Thủy Tài Lộc',
      slug: 'set-qua-phong-thuy-tai-loc',
      description: 'Bộ quà tặng mang ý nghĩa Bình An - Phú Quý - Phát Tài đón chào năm mới may mắn.',
      image: 'https://images.unsplash.com/photo-1606800052052-a08af7148866?auto=format&fit=crop&w=700&q=80',
      sortOrder: 6
    }
  ];

  const savedCategories = [];
  for (const c of categories) {
    const cat = await Category.findOneAndUpdate({ slug: c.slug }, c, { upsert: true, new: true });
    savedCategories.push(cat);
  }
  console.log(`[Seeder] Đã lưu ${savedCategories.length} danh mục quà tặng.`);
  return savedCategories;
};

module.exports = seedCategories;
