const bcrypt = require('bcryptjs');
const User = require('../../models/User');
const generateToken = require('../../utils/generateToken');
const { logAction } = require('../../middleware/auditLogger');

module.exports = {
  register: async ({ name, email, password, phone, address }, req) => {
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      throw new Error('Email này đã được sử dụng.');
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      phone: phone || '',
      address: address || '',
      role: 'customer'
    });

    await logAction(user._id, 'REGISTER', 'auth', `Khách hàng mới đăng ký: ${user.email}`, req);
    const token = generateToken(user);
    const userObj = user.toObject();
    delete userObj.password;
    return { user: userObj, token };
  },

  login: async ({ email, password }, req) => {
    const identifier = (email || '').trim().toLowerCase();
    const user = await User.findOne({
      $or: [
        { email: identifier },
        { username: identifier },
        { email: identifier.includes('@') ? identifier : `${identifier}@solixgifts.vn` }
      ]
    });
    if (!user) {
      throw new Error('Tài khoản hoặc mật khẩu không chính xác.');
    }
    if (user.status === 'banned') {
      throw new Error('Tài khoản của bạn đã bị khóa bởi Quản trị viên.');
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new Error('Email hoặc mật khẩu không chính xác.');
    }

    user.lastLogin = new Date();
    await user.save();

    await logAction(user._id, 'LOGIN', 'auth', `Đăng nhập thành công với vai trò: ${user.role}`, req);
    const token = generateToken(user);
    const userObj = user.toObject();
    delete userObj.password;
    return { user: userObj, token };
  },

  getProfile: async (userId) => {
    const user = await User.findById(userId).select('-password');
    if (!user) throw new Error('Không tìm thấy tài khoản.');
    return user;
  },

  updateProfile: async (userId, data, req) => {
    const user = await User.findById(userId);
    if (!user) throw new Error('Không tìm thấy tài khoản.');

    if (data.name) user.name = data.name;
    if (data.phone) user.phone = data.phone;
    if (data.address) user.address = data.address;
    if (data.avatar) user.avatar = data.avatar;

    if (Array.isArray(data.addresses)) {
      user.addresses = data.addresses;
      const defaultAddr = data.addresses.find(a => a.isDefault) || data.addresses[0];
      if (defaultAddr) {
        user.address = [
          defaultAddr.streetAddress,
          defaultAddr.ward,
          defaultAddr.district,
          defaultAddr.province
        ].filter(Boolean).join(', ');
      }
    }

    if (data.password && data.newPassword) {
      const isMatch = await bcrypt.compare(data.password, user.password);
      if (!isMatch) throw new Error('Mật khẩu cũ không chính xác.');
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(data.newPassword, salt);
    }

    await user.save();
    await logAction(user._id, 'UPDATE_PROFILE', 'auth', 'Cập nhật thông tin cá nhân', req);
    const userObj = user.toObject();
    delete userObj.password;
    return userObj;
  }
};
