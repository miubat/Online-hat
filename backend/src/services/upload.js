// Image uploads with multer. Public files live in backend/uploads/<folder>/
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const UPLOAD_ROOT = path.join(__dirname, '..', '..', 'uploads');
const MAX_MB = Number(process.env.UPLOAD_MAX_MB || 2);
const IMAGE_TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

// Returns a multer instance that saves one image into uploads/<folder>/
function imageUpload(folder) {
  const dir = path.join(UPLOAD_ROOT, folder);
  fs.mkdirSync(dir, { recursive: true });

  return multer({
    storage: multer.diskStorage({
      destination: dir,
      // Random name, so users can't guess or overwrite files
      filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + IMAGE_TYPES[file.mimetype]),
    }),
    limits: { fileSize: MAX_MB * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
      if (IMAGE_TYPES[file.mimetype]) return cb(null, true);
      const err = new Error('Only jpg, png or webp images');
      err.code = 'INVALID_FILE_TYPE';
      cb(err);
    },
  });
}

// Deletes a file by its public path (e.g. /uploads/shops/abc.jpg); ignores errors
function removeUpload(publicPath) {
  if (!publicPath) return;
  const file = path.join(UPLOAD_ROOT, publicPath.replace(/^\/uploads\//, ''));
  fs.promises.unlink(file).catch(() => {});
}

module.exports = { UPLOAD_ROOT, imageUpload, removeUpload };
