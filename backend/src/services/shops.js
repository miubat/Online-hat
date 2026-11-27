// FR-04: read a shop with its district (safe to show in public: no user_id)
const db = require('../db');

async function findShop(column, value) {
  const [rows] = await db.query(
    `SELECT s.id, s.shop_name, s.slug, s.upazila, s.bio, s.photo, s.verified, s.created_at,
            d.id AS district_id, d.name_bn AS district_bn, d.name_en AS district_en
     FROM sellers s JOIN districts d ON d.id = s.district_id
     WHERE s.${column} = ?`,
    [value]
  );
  if (!rows[0]) return null;
  return { ...rows[0], verified: Boolean(rows[0].verified) };
}

module.exports = { findShop };
