const StoreSetting = require('../../models/StoreSetting');

module.exports = {
  getSettings: async () => {
    let settings = await StoreSetting.findOne();
    if (!settings) {
      settings = await StoreSetting.create({});
    }
    return settings;
  },

  updateSettings: async (data) => {
    return await StoreSetting.findOneAndUpdate({}, data, { new: true, upsert: true });
  }
};
