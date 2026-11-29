const Notification = require('../models/Notification');

module.exports = {
  createNotification: async ({ recipient, recipientRole, title, message, type = 'system', data = {} }) => {
    try {
      return await Notification.create({
        recipient,
        recipientRole,
        title,
        message,
        type,
        data
      });
    } catch (err) {
      console.error('Notification error:', err.message);
    }
  }
};
