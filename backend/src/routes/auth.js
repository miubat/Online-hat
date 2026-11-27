// FR-01: sign up / log in with phone + OTP (no password)
const express = require('express');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const db = require('../db');
const { normalizePhone } = require('../services/phone');
const { createOtp, checkOtp } = require('../services/otp');
const { sendSms } = require('../services/sms');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const isProd = process.env.NODE_ENV === 'production';

// Rejects bad phone numbers and saves the clean one on req.phone
function validPhone(req, res, next) {
  req.phone = normalizePhone(req.body?.phone);
  if (!req.phone) return res.status(400).json({ error: 'INVALID_PHONE' });
  next();
}

// NFR-05: limit OTP requests per phone number
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.OTP_REQUEST_LIMIT || 3),
  keyGenerator: (req) => req.phone,
  handler: (req, res) => res.status(429).json({ error: 'TOO_MANY_REQUESTS' }),
});

// Step 1: send a code by SMS
router.post('/otp/request', validPhone, otpLimiter, async (req, res) => {
  const code = await createOtp(req.phone);
  await sendSms(req.phone, `Kheto কোড: ${code}`);

  const body = { message: 'OTP_SENT' };
  if (!isProd) body.devCode = code; // only for local testing
  res.json(body);
});

// Step 2: check the code, create the user if new, return a login token
router.post('/otp/verify', validPhone, async (req, res) => {
  const code = String(req.body.code || '');
  if (!/^\d{6}$/.test(code)) return res.status(400).json({ error: 'INVALID_CODE' });

  const result = await checkOtp(req.phone, code);
  if (result === 'TOO_MANY_ATTEMPTS') return res.status(429).json({ error: result });
  if (result !== 'OK') return res.status(400).json({ error: result });

  // Sign up on first login
  const [found] = await db.query('SELECT * FROM users WHERE phone = ?', [req.phone]);
  let user = found[0];
  const isNewUser = !user;

  if (isNewUser) {
    const [ins] = await db.query('INSERT INTO users (phone) VALUES (?)', [req.phone]);
    const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [ins.insertId]);
    user = rows[0];
  }

  const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
  });

  res.json({ token, user, isNewUser });
});

// Who am I? (checks the token works)
router.get('/me', requireAuth, async (req, res) => {
  const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
  if (!rows[0]) return res.status(404).json({ error: 'USER_NOT_FOUND' });
  res.json({ user: rows[0] });
});

module.exports = router;
