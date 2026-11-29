export const formatDate = (dateString, includeTime = true) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const options = {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  };
  if (includeTime) {
    options.hour = '2-digit';
    options.minute = '2-digit';
  }
  return date.toLocaleDateString('vi-VN', options);
};
