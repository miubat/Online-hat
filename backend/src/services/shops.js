// FR-04: read a shop with its district (safe to show in public: no user_id)
const db = require('../db');
const { ratingJson } = require('./reviews');

async function findShop(column, value) {
  const [rows] = await db.query(
    `SELECT s.id, s.shop_name, s.slug, s.sell_type, s.upazila, s.bio, s.photo, s.verified, s.created_at,
            s.rating_avg, s.rating_count, su.suspended_at,
            d.id AS district_id, d.name_bn AS district_bn, d.name_en AS district_en
     FROM sellers s JOIN districts d ON d.id = s.district_id JOIN users su ON su.id = s.user_id
     WHERE s.${column} = ?`,
    [value]
  );
  if (!rows[0]) return null;
  const { rating_avg, rating_count, suspended_at, ...shop } = rows[0];
  return {
    ...shop,
    verified: Boolean(shop.verified),
    suspended: Boolean(suspended_at), // FR-23: public pages hide suspended shops
    rating: ratingJson(rating_avg, rating_count),
  };
}

module.exports = { findShop };
