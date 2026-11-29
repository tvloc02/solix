const AuditLog = require('../../models/AuditLog');

module.exports = {
  getLogs: async (query = {}) => {
    // If query is a number or primitive string, treat as limit
    let limit = 20;
    let page = 1;
    let search = '';
    let moduleName = '';
    let action = '';

    if (typeof query === 'number' || (!isNaN(query) && typeof query === 'string')) {
      limit = Number(query);
    } else if (typeof query === 'object') {
      page = Math.max(1, parseInt(query.page) || 1);
      limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
      search = query.search ? query.search.trim() : '';
      moduleName = query.module ? query.module.trim() : '';
      action = query.action ? query.action.trim() : '';
    }

    const filter = {};

    if (moduleName && moduleName !== 'all') {
      filter.module = moduleName;
    }

    if (action && action !== 'all') {
      filter.action = action;
    }

    if (search) {
      filter.$or = [
        { userName: { $regex: search, $options: 'i' } },
        { details: { $regex: search, $options: 'i' } },
        { ipAddress: { $regex: search, $options: 'i' } },
        { action: { $regex: search, $options: 'i' } },
        { module: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      AuditLog.find(filter)
        .populate('user', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AuditLog.countDocuments(filter)
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1
    };
  },

  createLog: async (logData) => {
    return await AuditLog.create(logData);
  },

  clearLogs: async () => {
    return await AuditLog.deleteMany({});
  }
};

