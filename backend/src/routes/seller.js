// FR-04: seller sets up their shop (name, district, upazila, photo, short story)
const express = require('express');
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { imageUpload, removeUpload } = require('../services/upload');
const { findShop } = require('../services/shops');

const router = express.Router();
const photoUpload = imageUpload('shops');

// Shop links that would clash with app pages
const RESERVED_SLUGS = ['admin', 'api', 'shop', 'shops', 'seller', 'login', 'search', 'cart', 'uploads'];
const SLUG_RULE = /^[a-z0-9]+(-[a-z0-9]+)*$/; // e.g. natore-gur-2

// Every route here is for logged-in sellers only
router.use(requireAuth, requireRole('seller'));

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

  // Check the fields
  if (!shopName || shopName.length > 100) return fail(400, 'INVALID_SHOP_NAME');
  if (upazila && upazila.length > 50) return fail(400, 'INVALID_UPAZILA');
  if (bio && bio.length > 500) return fail(400, 'INVALID_BIO');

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
  const values = [shopName, slug, districtId, upazila, bio, photo];

  try {
    if (old) {
      await db.query(
        'UPDATE sellers SET shop_name=?, slug=?, district_id=?, upazila=?, bio=?, photo=? WHERE user_id=?',
        [...values, userId]
      );
    } else {
      await db.query(
        'INSERT INTO sellers (shop_name, slug, district_id, upazila, bio, photo, user_id) VALUES (?,?,?,?,?,?,?)',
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

module.exports = router;
