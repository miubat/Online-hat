// Create and check one-time codes (FR-01)
const crypto = require('crypto');
const db = require('../db');

const TTL_MINUTES = Number(process.env.OTP_TTL_MINUTES || 5);
const MAX_ATTEMPTS = Number(process.env.OTP_MAX_ATTEMPTS || 5);

const hash = (code) => crypto.createHash('sha256').update(code).digest('hex');

// Makes a new 6-digit code; older unused codes for this phone stop working
async function createOtp(phone) {
  const code = crypto.randomInt(0, 1000000).toString().padStart(6, '0');

  await db.query('UPDATE otp_codes SET used = TRUE WHERE phone = ? AND used = FALSE', [phone]);
  await db.query(
    `INSERT INTO otp_codes (phone, code_hash, expires_at)
     VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))`,
    [phone, hash(code), TTL_MINUTES]
  );

  return code;
}

// Returns 'OK', or an error code: 'OTP_EXPIRED' | 'TOO_MANY_ATTEMPTS' | 'WRONG_OTP'
async function checkOtp(phone, code) {
  const [rows] = await db.query(
    `SELECT id, code_hash, attempts FROM otp_codes
     WHERE phone = ? AND used = FALSE AND expires_at > NOW()
     ORDER BY id DESC LIMIT 1`,
    [phone]
  );
  const otp = rows[0];

  if (!otp) return 'OTP_EXPIRED';
  if (otp.attempts >= MAX_ATTEMPTS) return 'TOO_MANY_ATTEMPTS';

  // Constant-time compare so timing does not leak the code
  const match = crypto.timingSafeEqual(Buffer.from(otp.code_hash), Buffer.from(hash(code)));

  if (!match) {
    await db.query('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?', [otp.id]);
    return 'WRONG_OTP';
  }

  await db.query('UPDATE otp_codes SET used = TRUE WHERE id = ?', [otp.id]);
  return 'OK';
}

module.exports = { createOtp, checkOtp };
