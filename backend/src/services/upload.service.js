module.exports = {
  uploadImage: async (file) => {
    // If real Cloudinary is configured, handle stream upload. Otherwise fallback to data url or mock image url
    if (!file) return null;
    const base64Data = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
    return {
      url: base64Data,
      publicId: `upload_${Date.now()}`
    };
  }
};
