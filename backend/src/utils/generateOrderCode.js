const generateOrderCode = () => {
  const dateStr = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `SLX-${dateStr}-${randomDigits}`;
};

module.exports = generateOrderCode;
