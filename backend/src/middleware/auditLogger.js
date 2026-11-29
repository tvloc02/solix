const AuditLog = require('../models/AuditLog');

const logAction = async (userId, action, moduleName, details, req) => {
  try {
    const ipAddress = req ? (req.headers['x-forwarded-for'] || req.socket.remoteAddress) : '127.0.0.1';
    await AuditLog.create({
      user: userId,
      userName: req && req.user ? req.user.name : 'System',
      userRole: req && req.user ? req.user.role : 'system',
      action,
      module: moduleName,
      details: typeof details === 'object' ? JSON.stringify(details) : details,
      ipAddress: String(ipAddress)
    });
  } catch (error) {
    console.error('AuditLog Error:', error.message);
  }
};

module.exports = { logAction };
