const Notification = require('../../models/Notification');

module.exports = {
  getUserNotifications: async (user) => {
    const filter = {
      $or: [
        { recipient: user._id },
        { recipientRole: user.role },
        { recipientRole: 'all' }
      ]
    };
    return await Notification.find(filter).sort({ createdAt: -1 }).limit(30);
  },
  markAsRead: async (id) => {
    return await Notification.findByIdAndUpdate(id, { isRead: true }, { new: true });
  }
};
