const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/quan_ly_ban_hang');
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[Database Error] ${error.message}`);
    // If local MongoDB is not running in demo environment, don't crash the server so mock / fallback responses can still run
    console.warn('[Database] Warning: Continuing without strict DB connection for dev flexibility.');
  }
};

module.exports = connectDB;
