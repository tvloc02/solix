module.exports = {
  secret: process.env.JWT_SECRET || 'super_secret_food_store_jwt_key_2026_xyz',
  expiresIn: process.env.JWT_EXPIRE || '7d'
};
