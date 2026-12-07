// FR-04: seller sets up their shop (name, district, upazila, photo, short story)
// FR-05: seller sends NID for the Verified badge
const express = require('express');
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { imageUpload, privateImageUpload, removeUpload, removePrivate } = require('../services/upload');
const { findShop } = require('../services/shops');

const router = express.Router();
const photoUpload = imageUpload('shops');
const nidUpload = privateImageUpload('nid'); // private: only admin can see

// Shop links that would clash with app pages (keep in sync with frontend/src/app folders)
const RESERVED_SLUGS = [
  'admin', 'api', 'shop', 'shops', 'seller', 'login', 'search', 'cart', 'uploads',
  'account', 'checkout', 'orders', 'products', 'manifest', 'dordam', 'requests', 'districts',
];
// Seller type, chosen when opening the shop
const SELL_TYPES = ['retail', 'wholesale', 'both'];
const SLUG_RULE = /^[a-z0-9]+(-[a-z0-9]+)*$/; // e.g. natore-gur-2

// Every route here is for logged-in sellers only
router.use(requireAuth, requireRole('seller'));

// FR-06/07: /api/seller/products
router.use('/products', require('./sellerProducts'));

// FR-19: /api/seller/orders
router.use('/orders', require('./sellerOrders'));

// Trim text; '' becomes null. Returns undefined if the field was not sent.
function text(value) {
  if (value === undefined) return undefined;
  const t = String(value).trim();
  return t === '' ? null : t;
}

// "Natore Gur House!" -> "natore-gur-house". Bangla-only names give "shop".
function slugFrom(name) {
  const s = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
  return s.length >= 3 ? s : 'shop';
}

async function slugTaken(slug, userId) {
  const [rows] = await db.query('SELECT id FROM sellers WHERE slug = ? AND user_id <> ?', [slug, userId]);
  return rows.length > 0;
}

// Error code if the shop has products that do not fit the new type, else null.
//   retail    -> no product may have a wholesale price
//   wholesale -> every product needs a wholesale price
async function productsAgainstType(sellerId, sellType) {
  if (sellType === 'both') return null;
  const where = sellType === 'retail' ? 'wholesale_price IS NOT NULL' : 'wholesale_price IS NULL';
  const [[{ n }]] = await db.query(`SELECT COUNT(*) AS n FROM products WHERE seller_id = ? AND ${where}`, [sellerId]);
  if (!n) return null;
  return sellType === 'retail' ? 'HAS_WHOLESALE_PRODUCTS' : 'HAS_RETAIL_ONLY_PRODUCTS';
}

// My shop
router.get('/shop', async (req, res) => {
  const shop = await findShop('user_id', req.user.id);
  if (!shop) return res.status(404).json({ error: 'SHOP_NOT_FOUND' });
  res.json({ shop });
});

// Create my shop, or update it. Send JSON, or multipart form with an optional "photo" file.
// Only the fields you send are changed.
router.put('/shop', photoUpload.single('photo'), async (req, res) => {
  const userId = req.user.id;
  const newPhoto = req.file ? `/uploads/shops/${req.file.filename}` : null;

  // On any error, delete the photo we just saved
  const fail = (status, error) => {
    removeUpload(newPhoto);
    return res.status(status).json({ error });
  };

  const body = req.body || {};
  const [found] = await db.query('SELECT * FROM sellers WHERE user_id = ?', [userId]);
  const old = found[0]; // undefined = first time

  // New value if sent, else keep the old one
  const pick = (field) => (text(body[field]) !== undefined ? text(body[field]) : old?.[field] ?? null);
  const shopName = pick('shop_name');
  const upazila = pick('upazila');
  const bio = pick('bio');
  const districtId = body.district_id !== undefined ? Number(body.district_id) : old?.district_id;
  const sellType = pick('sell_type') || 'both';

  // Check the fields
  if (!shopName || shopName.length > 100) return fail(400, 'INVALID_SHOP_NAME');
  if (upazila && upazila.length > 50) return fail(400, 'INVALID_UPAZILA');
  if (bio && bio.length > 500) return fail(400, 'INVALID_BIO');
  if (!SELL_TYPES.includes(sellType)) return fail(400, 'INVALID_SELL_TYPE');

  // Changing type must not leave products that break the new type
  if (old && sellType !== old.sell_type) {
    const clash = await productsAgainstType(old.id, sellType);
    if (clash) return fail(409, clash);
  }

  const [district] = await db.query('SELECT id FROM districts WHERE id = ?', [districtId || 0]);
  if (!district[0]) return fail(400, 'INVALID_DISTRICT');

  // Shop link: seller's own choice, or made from the shop name the first time
  let slug = old?.slug;
  if (text(body.slug)) {
    slug = text(body.slug).toLowerCase();
    if (slug.length < 3 || slug.length > 60 || !SLUG_RULE.test(slug)) return fail(400, 'INVALID_SLUG');
    if (RESERVED_SLUGS.includes(slug) || (await slugTaken(slug, userId))) return fail(409, 'SLUG_TAKEN');
  } else if (!slug) {
    slug = slugFrom(shopName);
    if (RESERVED_SLUGS.includes(slug) || (await slugTaken(slug, userId))) slug = `${slug}-${userId}`;
  }

  const photo = newPhoto || old?.photo || null;
  const values = [shopName, slug, sellType, districtId, upazila, bio, photo];

  try {
    if (old) {
      await db.query(
        'UPDATE sellers SET shop_name=?, slug=?, sell_type=?, district_id=?, upazila=?, bio=?, photo=? WHERE user_id=?',
        [...values, userId]
      );
    } else {
      await db.query(
        'INSERT INTO sellers (shop_name, slug, sell_type, district_id, upazila, bio, photo, user_id) VALUES (?,?,?,?,?,?,?,?)',
        [...values, userId]
      );
    }
  } catch (err) {
    // Two sellers grabbed the same link at the same moment
    if (err.code === 'ER_DUP_ENTRY') return fail(409, 'SLUG_TAKEN');
    removeUpload(newPhoto);
    throw err;
  }

  // New photo saved, so the old one is not needed
  if (newPhoto && old?.photo) removeUpload(old.photo);

  res.status(old ? 200 : 201).json({ shop: await findShop('user_id', userId) });
});

// FR-05: my latest verification (null if never sent)
router.get('/verification', async (req, res) => {
  const [rows] = await db.query(
    `SELECT v.id, v.status, v.note, v.created_at, v.reviewed_at
     FROM nid_verifications v JOIN sellers s ON s.id = v.seller_id
     WHERE s.user_id = ? ORDER BY v.id DESC LIMIT 1`,
    [req.user.id]
  );
  res.json({ verification: rows[0] || null });
});

// FR-05: send NID number + NID photo (multipart form, file field "nid_photo")
router.post('/verification', nidUpload.single('nid_photo'), async (req, res) => {
  const nidFile = req.file ? `nid/${req.file.filename}` : null;

  // On any error, delete the photo we just saved
  const fail = (status, error) => {
    removePrivate(nidFile);
    return res.status(status).json({ error });
  };

  // BD NID numbers are 10, 13 or 17 digits
  const nidNumber = String(req.body?.nid_number || '').replace(/\s/g, '');
  if (!/^(\d{10}|\d{13}|\d{17})$/.test(nidNumber)) return fail(400, 'INVALID_NID_NUMBER');
  if (!nidFile) return fail(400, 'NID_PHOTO_REQUIRED');

  // Shop must exist first (FR-04)
  const [shops] = await db.query('SELECT id, verified FROM sellers WHERE user_id = ?', [req.user.id]);
  const shop = shops[0];
  if (!shop) return fail(409, 'SHOP_REQUIRED');
  if (shop.verified) return fail(409, 'ALREADY_VERIFIED');

  const [pending] = await db.query(
    "SELECT id FROM nid_verifications WHERE seller_id = ? AND status = 'pending'",
    [shop.id]
  );
  if (pending[0]) return fail(409, 'ALREADY_PENDING');

  const [ins] = await db.query(
    'INSERT INTO nid_verifications (seller_id, nid_number, nid_file) VALUES (?, ?, ?)',
    [shop.id, nidNumber, nidFile]
  );
  const [rows] = await db.query(
    'SELECT id, status, note, created_at, reviewed_at FROM nid_verifications WHERE id = ?',
    [ins.insertId]
  );
  res.status(201).json({ verification: rows[0] });
});

module.exports = router;
