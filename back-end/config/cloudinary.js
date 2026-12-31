const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const { matchesSignature } = require('../policies/input');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// A 400 the error handler can pass on as-is, rather than a 500.
class UploadError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UploadError';
    this.status = 400;
  }
}

const HEAD_BYTES = 16;

// Reads the first bytes of the upload so the file signature can be checked
// before anything is sent to Cloudinary. A .exe renamed to .png fails here.
const readHead = (stream) => new Promise((resolve, reject) => {
  const chunks = [];
  let length = 0;

  const cleanup = () => {
    stream.removeListener('readable', onReadable);
    stream.removeListener('end', onEnd);
    stream.removeListener('error', onError);
  };
  const finish = () => {
    cleanup();
    resolve(Buffer.concat(chunks));
  };
  function onReadable() {
    let chunk = stream.read();
    while (chunk !== null) {
      chunks.push(chunk);
      length += chunk.length;
      if (length >= HEAD_BYTES) return finish();
      chunk = stream.read();
    }
    return undefined;
  }
  function onEnd() {
    finish();
  }
  function onError(error) {
    cleanup();
    reject(error);
  }

  stream.on('readable', onReadable);
  stream.on('end', onEnd);
  stream.on('error', onError);
  onReadable();
});

// A small multer storage engine that streams straight to Cloudinary.
// It replaces multer-storage-cloudinary, which pins cloudinary v1 and makes
// `npm ci` fail against the cloudinary v2 SDK this project uses.
class CloudinaryStorageEngine {
  _handleFile(req, file, cb) {
    readHead(file.stream)
      .then((head) => {
        if (head.length < HEAD_BYTES || !matchesSignature(head)) {
          return cb(new UploadError('That file is not a JPEG, PNG or WebP image'));
        }
        // The bytes read for the check go back on the front of the stream.
        file.stream.unshift(head);

        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'mazadly',
            allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
            transformation: [{ width: 1000, crop: 'limit' }],
          },
          (error, result) => {
            if (error) return cb(new UploadError('That image could not be stored'));
            return cb(null, { path: result.secure_url, filename: result.public_id, size: result.bytes });
          },
        );
        file.stream.pipe(stream);
        return undefined;
      })
      .catch(cb);
  }

  _removeFile(req, file, cb) {
    cb(null);
  }
}

const upload = multer({
  storage: new CloudinaryStorageEngine(),
  limits: { fileSize: 10 * 1024 * 1024, files: 5 },
  fileFilter(req, file, cb) {
    // The declared type is only a first filter; the signature check above is
    // the one that decides.
    if (!/^image\//.test(file.mimetype || '')) {
      return cb(new UploadError('Only image uploads are accepted'));
    }
    return cb(null, true);
  },
});

module.exports = { cloudinary, upload, UploadError };
