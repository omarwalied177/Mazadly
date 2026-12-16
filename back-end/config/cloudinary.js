const cloudinary = require('cloudinary').v2;
const multer = require('multer');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// A small multer storage engine that streams straight to Cloudinary.
// It replaces multer-storage-cloudinary, which pins cloudinary v1 and makes
// `npm ci` fail against the cloudinary v2 SDK this project uses.
class CloudinaryStorageEngine {
  _handleFile(req, file, cb) {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'mazadly',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        transformation: [{ width: 1000, crop: 'limit' }],
      },
      (error, result) => {
        if (error) return cb(error);
        return cb(null, { path: result.secure_url, filename: result.public_id, size: result.bytes });
      }
    );
    file.stream.pipe(stream);
  }

  _removeFile(req, file, cb) {
    cb(null);
  }
}

const upload = multer({ storage: new CloudinaryStorageEngine(), limits: { fileSize: 10 * 1024 * 1024 } });

module.exports = { cloudinary, upload };
