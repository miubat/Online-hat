// Image uploads with multer.
//   Public files  -> backend/uploads/<folder>/  (served at /uploads, e.g. shop photos)
//   Private files -> backend/private/<folder>/  (never served directly, e.g. NID photos)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const UPLOAD_ROOT = path.join(__dirname, '..', '..', 'uploads');
const PRIVATE_ROOT = path.join(__dirname, '..', '..', 'private');
const MAX_MB = Number(process.env.UPLOAD_MAX_MB || 2);
const IMAGE_TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

// Multer that saves up to maxFiles images into <root>/<folder>/ with random names
function makeUpload(root, folder, maxFiles = 1) {
  const dir = path.join(root, folder);
  fs.mkdirSync(dir, { recursive: true });

  return multer({
    storage: multer.diskStorage({
      destination: dir,
      // Random name, so users can't guess or overwrite files
      filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + IMAGE_TYPES[file.mimetype]),
    }),
    limits: { fileSize: MAX_MB * 1024 * 1024, files: maxFiles },
    fileFilter: (req, file, cb) => {
      if (IMAGE_TYPES[file.mimetype]) return cb(null, true);
      const err = new Error('Only jpg, png or webp images');
      err.code = 'INVALID_FILE_TYPE';
      cb(err);
    },
  });
}

const imageUpload = (folder, maxFiles) => makeUpload(UPLOAD_ROOT, folder, maxFiles);
const privateImageUpload = (folder) => makeUpload(PRIVATE_ROOT, folder);

// Deletes a public file by its URL path (e.g. /uploads/shops/abc.jpg); ignores errors
function removeUpload(publicPath) {
  if (!publicPath) return;
  const file = path.join(UPLOAD_ROOT, publicPath.replace(/^\/uploads\//, ''));
  fs.promises.unlink(file).catch(() => {});
}

// Deletes a private file by its stored path (e.g. nid/abc.jpg); ignores errors
function removePrivate(storedPath) {
  if (!storedPath) return;
  fs.promises.unlink(path.join(PRIVATE_ROOT, storedPath)).catch(() => {});
}

module.exports = { UPLOAD_ROOT, PRIVATE_ROOT, imageUpload, privateImageUpload, removeUpload, removePrivate };
