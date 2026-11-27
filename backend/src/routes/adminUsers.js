// FR-23: admin manages users and sellers.
// Mounted inside routes/admin.js, so the user is already a logged-in admin.
const express = require('express');
const db = require('../db');
const { ratingJson } = require('../services/reviews');

const router = express.Router();
const PAGE_SIZE = 20;

const pageOf = (q) => Math.max(1, Number(q.page) || 1);
const like = (s) => `%${s.replace(/[\\%_]/g, '\\$&')}%`;

// Users: ?q=phone or name &role=buyer|seller|admin &suspended=true &page=1
router.get('/users', async (req, res) => {
  const where = ['1 = 1'];
  const params = [];
  const { q, role, suspended } = req.query;

  if (typeof q === 'string' && q.trim()) {
    where.push('(u.phone LIKE ? OR u.name LIKE ?)');
    params.push(like(q.trim()), like(q.trim()));
  }
  if (role !== undefined) {
    if (!['buyer', 'seller', 'admin'].includes(role)) return res.status(400).json({ error: 'INVALID_ROLE' });
    where.push('u.role = ?');
    params.push(role);
  }
  if (suspended === 'true') where.push('u.suspended_at IS NOT NULL');

  const page = pageOf(req.query);
  const [rows] = await db.query(
    `SELECT u.id, u.phone, u.name, u.role, u.created_at, u.suspended_at, u.suspend_reason,
            s.id AS shop_id, s.shop_name, s.slug
     FROM users u LEFT JOIN sellers s ON s.user_id = u.id
     WHERE ${where.join(' AND ')}
     ORDER BY u.id DESC LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, (page - 1) * PAGE_SIZE]
  );

  const users = rows.map((u) => ({
    id: u.id,
    phone: u.phone,
    name: u.name,
    role: u.role,
    created_at: u.created_at,
    suspended: u.suspended_at ? { at: u.suspended_at, reason: u.suspend_reason } : null,
    shop: u.shop_id ? { id: u.shop_id, name: u.shop_name, slug: u.slug } : null,
  }));
  res.json({ users, page });
});

// Suspend: user can't log in, old tokens stop working, their shop is hidden
router.post('/users/:id/suspend', async (req, res) => {
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
  if (!reason || reason.length > 255) return res.status(400).json({ error: 'INVALID_REASON' });

  const [rows] = await db.query('SELECT id, role, suspended_at FROM users WHERE id = ?', [Number(req.params.id) || 0]);
  const user = rows[0];
  if (!user) return res.status(404).json({ error: 'USER_NOT_FOUND' });
  if (user.role === 'admin') return res.status(403).json({ error: 'CANNOT_SUSPEND_ADMIN' });
  if (user.suspended_at) return res.status(409).json({ error: 'ALREADY_SUSPENDED' });

  await db.query('UPDATE users SET suspended_at = NOW(), suspend_reason = ? WHERE id = ?', [reason, user.id]);
  res.json({ user: { id: user.id, suspended: true, reason } });
});

router.post('/users/:id/unsuspend', async (req, res) => {
  const [rows] = await db.query('SELECT id, suspended_at FROM users WHERE id = ?', [Number(req.params.id) || 0]);
  const user = rows[0];
  if (!user) return res.status(404).json({ error: 'USER_NOT_FOUND' });
  if (!user.suspended_at) return res.status(409).json({ error: 'NOT_SUSPENDED' });

  await db.query('UPDATE users SET suspended_at = NULL, suspend_reason = NULL WHERE id = ?', [user.id]);
  res.json({ user: { id: user.id, suspended: false } });
});

// Sellers with simple numbers: ?verified=true|false &q=shop name or phone &page=1
router.get('/sellers', async (req, res) => {
  const where = ['1 = 1'];
  const params = [];
  const { q, verified } = req.query;

  if (typeof q === 'string' && q.trim()) {
    where.push('(s.shop_name LIKE ? OR u.phone LIKE ?)');
    params.push(like(q.trim()), like(q.trim()));
  }
  if (verified !== undefined) {
    if (!['true', 'false'].includes(verified)) return res.status(400).json({ error: 'INVALID_QUERY' });
    where.push('s.verified = ?');
    params.push(verified === 'true');
  }

  const page = pageOf(req.query);
  const [rows] = await db.query(
    `SELECT s.id, s.shop_name, s.slug, s.verified, s.rating_avg, s.rating_count, s.created_at,
            u.id AS user_id, u.phone, u.suspended_at, d.name_en AS district_en, d.name_bn AS district_bn,
            (SELECT COUNT(*) FROM products p WHERE p.seller_id = s.id) AS product_count,
            (SELECT COUNT(*) FROM orders o WHERE o.seller_id = s.id) AS order_count
     FROM sellers s JOIN users u ON u.id = s.user_id JOIN districts d ON d.id = s.district_id
     WHERE ${where.join(' AND ')}
     ORDER BY s.id DESC LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, (page - 1) * PAGE_SIZE]
  );

  const sellers = rows.map((s) => ({
    id: s.id,
    shop_name: s.shop_name,
    slug: s.slug,
    verified: Boolean(s.verified),
    rating: ratingJson(s.rating_avg, s.rating_count),
    user_id: s.user_id,
    phone: s.phone,
    suspended: Boolean(s.suspended_at),
    district_en: s.district_en,
    district_bn: s.district_bn,
    product_count: s.product_count,
    order_count: s.order_count,
    created_at: s.created_at,
  }));
  res.json({ sellers, page });
});

// Take the Verified badge away (e.g. after complaints). Seller can send NID again.
router.post('/sellers/:id/unverify', async (req, res) => {
  const [rows] = await db.query('SELECT id, verified FROM sellers WHERE id = ?', [Number(req.params.id) || 0]);
  const seller = rows[0];
  if (!seller) return res.status(404).json({ error: 'SELLER_NOT_FOUND' });
  if (!seller.verified) return res.status(409).json({ error: 'NOT_VERIFIED' });

  await db.query('UPDATE sellers SET verified = FALSE WHERE id = ?', [seller.id]);
  res.json({ seller: { id: seller.id, verified: false } });
});

module.exports = router;
