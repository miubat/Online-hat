// FR-05: admin checks seller NIDs and gives the Verified badge
// FR-23: users, sellers, categories, districts, featured products (see adminUsers.js, adminCatalog.js)
const path = require('path');
const express = require('express');
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { PRIVATE_ROOT } = require('../services/upload');
const { sendSms } = require('../services/sms');

const router = express.Router();

// Every route here is for admins only
router.use(requireAuth, requireRole('admin'));

router.use(require('./adminUsers'));
router.use(require('./adminCatalog'));

// One verification with its shop and seller phone (null if not found)
async function findVerification(id) {
  const [rows] = await db.query(
    `SELECT v.id, v.status, v.nid_number, v.nid_file, v.note, v.created_at, v.reviewed_at,
            s.id AS seller_id, s.shop_name, s.slug, u.phone, u.name AS seller_name
     FROM nid_verifications v
     JOIN sellers s ON s.id = v.seller_id
     JOIN users u ON u.id = s.user_id
     WHERE v.id = ?`,
    [Number(id) || 0]
  );
  return rows[0] || null;
}

// Hide the file path; give the admin a link to view the photo instead
function toJson(v) {
  const { nid_file, ...rest } = v;
  return { ...rest, nid_photo_url: `/api/admin/verifications/${v.id}/nid-photo` };
}

// List verifications, pending first by default: ?status=pending|approved|rejected
router.get('/verifications', async (req, res) => {
  const status = req.query.status || 'pending';
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'INVALID_STATUS' });
  }

  const [rows] = await db.query(
    `SELECT v.id, v.status, v.nid_number, v.note, v.created_at, v.reviewed_at,
            s.id AS seller_id, s.shop_name, s.slug, u.phone, u.name AS seller_name
     FROM nid_verifications v
     JOIN sellers s ON s.id = v.seller_id
     JOIN users u ON u.id = s.user_id
     WHERE v.status = ? ORDER BY v.id`,
    [status]
  );
  res.json({ verifications: rows.map((v) => toJson(v)) });
});

// NID photo (private file, admin only, never cached)
router.get('/verifications/:id/nid-photo', async (req, res) => {
  const v = await findVerification(req.params.id);
  if (!v) return res.status(404).json({ error: 'VERIFICATION_NOT_FOUND' });

  res.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
  res.sendFile(path.join(PRIVATE_ROOT, v.nid_file));
});

// Approve: shop gets the Verified badge
router.post('/verifications/:id/approve', async (req, res) => {
  const v = await findVerification(req.params.id);
  if (!v) return res.status(404).json({ error: 'VERIFICATION_NOT_FOUND' });
  if (v.status !== 'pending') return res.status(409).json({ error: 'NOT_PENDING' });

  await db.query(
    "UPDATE nid_verifications SET status = 'approved', reviewed_by = ?, reviewed_at = NOW() WHERE id = ?",
    [req.user.id, v.id]
  );
  await db.query('UPDATE sellers SET verified = TRUE WHERE id = ?', [v.seller_id]);
  await sendSms(v.phone, 'Kheto: অভিনন্দন! আপনার দোকান এখন Verified।');

  res.json({ verification: toJson(await findVerification(v.id)) });
});

// Reject: seller sees the reason and can send again
router.post('/verifications/:id/reject', async (req, res) => {
  const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';
  if (!note || note.length > 255) return res.status(400).json({ error: 'INVALID_NOTE' });

  const v = await findVerification(req.params.id);
  if (!v) return res.status(404).json({ error: 'VERIFICATION_NOT_FOUND' });
  if (v.status !== 'pending') return res.status(409).json({ error: 'NOT_PENDING' });

  await db.query(
    "UPDATE nid_verifications SET status = 'rejected', note = ?, reviewed_by = ?, reviewed_at = NOW() WHERE id = ?",
    [note, req.user.id, v.id]
  );
  await sendSms(v.phone, `Kheto: আপনার NID যাচাই হয়নি। কারণ: ${note}। আবার পাঠান।`);

  res.json({ verification: toJson(await findVerification(v.id)) });
});

module.exports = router;
