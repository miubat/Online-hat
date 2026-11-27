// Dev-only helpers for testing. Not mounted in production (see app.js).
const express = require('express');
const { normalizePhone } = require('../services/phone');
const { sentTo } = require('../services/sms');

const router = express.Router();

// SMS sent to a phone: GET /api/dev/sms?phone=01712345678
router.get('/sms', (req, res) => {
  const phone = normalizePhone(req.query.phone);
  if (!phone) return res.status(400).json({ error: 'INVALID_PHONE' });
  res.json({ messages: sentTo(phone) });
});

module.exports = router;
