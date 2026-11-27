// Makes a phone number an admin (creates the user if new).
// Usage: npm run make-admin -- 01712345678
require('dotenv').config({ quiet: true });
const db = require('../src/db');
const { normalizePhone } = require('../src/services/phone');

async function main() {
  const phone = normalizePhone(process.argv[2]);
  if (!phone) {
    console.error('Give a valid BD phone number, e.g. npm run make-admin -- 01712345678');
    process.exit(1);
  }

  // New user -> insert as admin; existing user -> change role to admin
  await db.query(
    "INSERT INTO users (phone, role) VALUES (?, 'admin') ON DUPLICATE KEY UPDATE role = 'admin'",
    [phone]
  );
  console.log(`${phone} is now an admin. Log in again to get an admin token.`);
  await db.end();
}

main().catch((err) => {
  console.error('make-admin failed:', err.message);
  process.exit(1);
});
