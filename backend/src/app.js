// Express app setup (kept separate from server.js so it is easy to test)
const express = require('express');
const multer = require('multer');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const districtRoutes = require('./routes/districts');
const categoryRoutes = require('./routes/categories');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const offerRoutes = require('./routes/offers');
const requestRoutes = require('./routes/requests');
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
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/requests', requestRoutes);

// Test helpers (e.g. read sent SMS); never in production
if (process.env.NODE_ENV !== 'production') app.use('/api/dev', require('./routes/dev'));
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
    const codes = { LIMIT_FILE_SIZE: 'FILE_TOO_LARGE', LIMIT_FILE_COUNT: 'TOO_MANY_PHOTOS' };
    const error = codes[err.code] || 'BAD_UPLOAD';
    return res.status(400).json({ error });
  }
  console.error(err);
  res.status(500).json({ error: 'SERVER_ERROR' });
});

module.exports = app;
