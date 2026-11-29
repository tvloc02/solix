const bcrypt = require('bcryptjs');
const User = require('../../models/User');
const { getPagination, formatPaginatedResponse } = require('../../utils/pagination');
const { logAction } = require('../../middleware/auditLogger');

module.exports = {
  listUsers: async ({ page, limit, role, search, status }) => {
    const { page: p, limit: l, skip } = getPagination(page, limit);
    const filter = {};
    if (role) filter.role = role;
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }
    const [items, total] = await Promise.all([
      User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(l),
      User.countDocuments(filter)
    ]);
    return formatPaginatedResponse(items, total, p, l);
  },

  createUser: async (data, req) => {
    const existing = await User.findOne({ email: data.email.toLowerCase() });
    if (existing) throw new Error('Email đã tồn tại.');
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(data.password, salt);

    const user = await User.create({
      ...data,
      email: data.email.toLowerCase(),
      password: hashedPassword
    });
    await logAction(req.user._id, 'CREATE_USER', 'users', `Tạo tài khoản: ${user.email} (${user.role})`, req);
    const userObj = user.toObject();
    delete userObj.password;
    return userObj;
  },

  updateUser: async (id, data, req) => {
    const user = await User.findById(id);
    if (!user) throw new Error('Không tìm thấy tài khoản.');

    if (data.password) {
      const salt = await bcrypt.genSalt(10);
      data.password = await bcrypt.hash(data.password, salt);
    } else {
      delete data.password;
    }

    const updated = await User.findByIdAndUpdate(id, data, { new: true }).select('-password');
    await logAction(req.user._id, 'UPDATE_USER', 'users', `Cập nhật tài khoản ID: ${id}`, req);
    return updated;
  },

  deleteUser: async (id, req) => {
    const user = await User.findById(id);
    if (!user) throw new Error('Không tìm thấy tài khoản.');
    if (user.role === 'admin') throw new Error('Không thể xóa tài khoản Quản trị viên tối cao.');
    await User.findByIdAndDelete(id);
    await logAction(req.user._id, 'DELETE_USER', 'users', `Xóa tài khoản: ${user.email}`, req);
    return { deleted: true };
  }
};
