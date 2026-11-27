// Express app setup (kept separate from server.js so it is easy to test)
const express = require('express');
const multer = require('multer');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const districtRoutes = require('./routes/districts');
const sellerRoutes = require('./routes/seller');
const shopRoutes = require('./routes/shops');
const { UPLOAD_ROOT } = require('./services/upload');

const app = express();
app.use(express.json());

// Public photos (shop, product). Private files like NID must NOT go in this folder.
app.use(
  '/uploads',
  express.static(UPLOAD_ROOT, { setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff') })
);

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/districts', districtRoutes);
app.use('/api/seller', sellerRoutes);
app.use('/api/shops', shopRoutes);
app.use('/api/admin', adminRoutes);

// Unknown route
app.use((req, res) => res.status(404).json({ error: 'NOT_FOUND' }));

// Errors: bad JSON / bad upload give 400, everything else 500
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'BAD_JSON' });
  if (err.code === 'INVALID_FILE_TYPE') return res.status(400).json({ error: 'INVALID_FILE_TYPE' });
  if (err instanceof multer.MulterError) {
    const error = err.code === 'LIMIT_FILE_SIZE' ? 'FILE_TOO_LARGE' : 'BAD_UPLOAD';
    return res.status(400).json({ error });
  }
  console.error(err);
  res.status(500).json({ error: 'SERVER_ERROR' });
});

module.exports = app;
