const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const connectDB = require('../config/database');
const User = require('../models/User');
const StoreSetting = require('../models/StoreSetting');
const Coupon = require('../models/Coupon');
const Supplier = require('../models/Supplier');
const seedRolesAndPermissions = require('./roles.seeder');
const seedCategories = require('./categories.seeder');
const seedProducts = require('./products.seeder');

const runMasterSeeder = async () => {
  try {
    await connectDB();
    console.log('--- KHỞI CHẠY HỆ THỐNG SEED DATA DỰ ÁN BÁN HÀNG SOLIX ---');

    // 1. Roles & Permissions
    await seedRolesAndPermissions();

    // 2. Categories
    const categories = await seedCategories();

    // 3. Products & Inventory
    await seedProducts(categories);

    // 4. Default Users
    console.log('[Seeder] Khởi tạo tài khoản Admin, Manager, Staff, Customer...');
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('123456', salt);

    const users = [
      {
        name: 'Quản Trị Viên Tối Cao (Admin)',
        email: 'admin@solixfood.vn',
        password: hashedPassword,
        phone: '0901234567',
        role: 'admin',
        address: 'Trung tâm Vận hành Solix, Tòa nhà Bitexco, Q1, TP.HCM',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'
      },
      {
        name: 'Nguyễn Văn Quản Lý (Manager)',
        email: 'manager@solixfood.vn',
        password: hashedPassword,
        phone: '0912345678',
        role: 'manager',
        address: 'Chi nhánh Solix Food Quận 1',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80'
      },
      {
        name: 'Trần Thị Thu Ngân (Staff)',
        email: 'staff@solixfood.vn',
        password: hashedPassword,
        phone: '0923456789',
        role: 'staff',
        address: 'Chi nhánh Solix Food Quận 1',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80'
      },
      {
        name: 'Lê Khách Hàng (Customer)',
        email: 'khachhang@gmail.com',
        password: hashedPassword,
        phone: '0988776655',
        role: 'customer',
        address: '45/12 Lê Lợi, P. Bến Nghé, Quận 1, TP.HCM',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'
      }
    ];

    for (const u of users) {
      await User.findOneAndUpdate({ email: u.email }, u, { upsert: true, new: true });
    }

    // 5. Store Settings
    await StoreSetting.findOneAndUpdate(
      {},
      {
        storeName: 'SOLIX FAST FOOD & DRINKS',
        hotline: '1900 888 999',
        email: 'contact@solixfood.vn',
        address: '123 Đường Công Nghệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
        openHours: '08:00 - 23:00 hàng ngày',
        deliveryFee: 15000,
        freeShippingThreshold: 200000,
        bannerHeadline: 'Bảo Mật Doanh Nghiệp Không Còn Phức Tạp',
        bannerSubline: 'Thực đơn đồ ăn nhanh chuẩn vị đậm đà - Giao siêu tốc trong 20 phút!',
        themeConfig: {
          managementTheme: 'solix-gradient',
          sidebarLayout: 'default',
          primaryColor: '#ec4899',
          accentColor: '#3b82f6'
        }
      },
      { upsert: true, new: true }
    );

    // 6. Coupons
    const sampleCoupons = [
      {
        code: 'SOLIX50',
        description: 'Giảm 50% tối đa 50.000đ cho đơn hàng từ 100.000đ',
        discountType: 'percentage',
        discountValue: 50,
        minOrderValue: 100000,
        maxDiscount: 50000,
        usageLimit: 500,
        isActive: true
      },
      {
        code: 'FREESHIP',
        description: 'Miễn phí giao hàng cho đơn từ 150.000đ',
        discountType: 'fixed',
        discountValue: 15000,
        minOrderValue: 150000,
        usageLimit: 1000,
        isActive: true
      },
      {
        code: 'WELCOME20',
        description: 'Giảm ngay 20.000đ cho khách hàng mới',
        discountType: 'fixed',
        discountValue: 20000,
        minOrderValue: 80000,
        usageLimit: 200,
        isActive: true
      }
    ];

    for (const cp of sampleCoupons) {
      await Coupon.findOneAndUpdate({ code: cp.code }, cp, { upsert: true, new: true });
    }

    // 7. Suppliers
    const suppliers = [
      {
        name: 'Công ty Thực phẩm Sạch CP Group',
        contactPerson: 'Anh Tuấn',
        phone: '0909112233',
        email: 'cpgroup@supplier.vn',
        address: 'Khu công nghiệp Tân Bình, TP.HCM'
      },
      {
        name: 'Nhà cung cấp Rau củ Quả Đà Lạt Farm',
        contactPerson: 'Chị Mai',
        phone: '0908445566',
        email: 'dalatfarm@supplier.vn',
        address: 'Đơn Dương, Lâm Đồng'
      }
    ];

    for (const s of suppliers) {
      await Supplier.findOneAndUpdate({ name: s.name }, s, { upsert: true, new: true });
    }

    console.log('=== HOÀN TẤT SEED TOÀN BỘ DỮ LIỆU THÀNH CÔNG ===');
    console.log('Tài khoản test:');
    console.log('Admin:    admin@solixfood.vn    / pass: 123456');
    console.log('Manager:  manager@solixfood.vn  / pass: 123456');
    console.log('Staff:    staff@solixfood.vn    / pass: 123456');
    console.log('Customer: khachhang@gmail.com   / pass: 123456');

  } catch (err) {
    console.error('Seeder error:', err);
  }
};

if (require.main === module) {
  runMasterSeeder().then(() => process.exit(0));
}

module.exports = runMasterSeeder;
