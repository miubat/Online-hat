// FR-06/07: read products and turn DB rows into clean JSON
const db = require('../db');
const { ratingJson } = require('./reviews');

const MAX_PHOTOS = 5;
const RETAIL_UNITS = ['kg', 'piece', 'litre', 'dozen'];
// FR-28: how many kg one wholesale unit is (stock is kept in kg for wholesale products)
const KG_PER_UNIT = { mon: 40, kg: 1 };
const WHOLESALE_UNITS = Object.keys(KG_PER_UNIT);

// DECIMAL comes from MySQL as a string; send numbers to the app
const num = (v) => (v === null ? null : Number(v));

// Tables every product query needs (pc = parent category, e.g. Sweeteners for Gur)
const FROM = `FROM products p
  JOIN categories c ON c.id = p.category_id
  LEFT JOIN categories pc ON pc.id = c.parent_id
  JOIN sellers s ON s.id = p.seller_id
  JOIN users su ON su.id = s.user_id
  JOIN districts d ON d.id = s.district_id`;

// What buyers may see: active product from a seller who is not suspended (FR-23)
const PUBLIC_SQL = "p.status = 'active' AND su.suspended_at IS NULL";
const isPublic = (p) => p.status === 'active' && !p.seller_suspended_at;

// Products matching a WHERE clause, each with photos, category and shop.
// e.g. findProducts('p.seller_id = ?', [5], { orderBy: 'p.retail_price ASC', limit: 20, offset: 0 })
async function findProducts(where, params, { orderBy = 'p.id DESC', limit, offset = 0 } = {}) {
  let sql = `SELECT p.*, c.name_bn AS category_bn, c.name_en AS category_en,
                    s.shop_name, s.slug AS shop_slug, s.verified AS shop_verified,
                    s.rating_avg AS shop_rating_avg, s.rating_count AS shop_rating_count,
                    su.suspended_at AS seller_suspended_at,
                    d.name_bn AS district_bn, d.name_en AS district_en
             ${FROM} WHERE ${where} ORDER BY ${orderBy}`;
  if (limit) {
    sql += ' LIMIT ? OFFSET ?';
    params = [...params, limit, offset];
  }
  const [rows] = await db.query(sql, params);
  if (!rows.length) return [];

  // All photos in one query, then give each product its own
  const [images] = await db.query(
    'SELECT id, product_id, url FROM product_images WHERE product_id IN (?) ORDER BY id',
    [rows.map((r) => r.id)]
  );
  return rows.map((r) => ({
    ...r,
    images: images.filter((i) => i.product_id === r.id).map(({ id, url }) => ({ id, url })),
  }));
}

// How many products match (for pagination)
async function countProducts(where, params) {
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total ${FROM} WHERE ${where}`, params);
  return total;
}

// One product, or null
async function findProduct(id) {
  const [product] = await findProducts('p.id = ?', [Number(id) || 0]);
  return product || null;
}

// Clean JSON shape for the app
function productJson(p) {
  return {
    id: p.id,
    title: p.title,
    description: p.description,
    category: { id: p.category_id, name_bn: p.category_bn, name_en: p.category_en },
    retail: { price: num(p.retail_price), unit: p.retail_unit },
    // null means "retail only"
    wholesale: p.wholesale_price === null
      ? null
      : { price: num(p.wholesale_price), unit: p.wholesale_unit, min_qty: num(p.min_wholesale_qty) },
    stock: num(p.stock),
    status: p.status,
    featured: Boolean(p.featured), // FR-23: picked by admin for the home page
    negotiable: Boolean(p.negotiable), // FR-27: bargaining allowed
    rating: ratingJson(p.rating_avg, p.rating_count), // FR-21
    images: p.images,
    shop: {
      name: p.shop_name,
      slug: p.shop_slug,
      verified: Boolean(p.shop_verified),
      rating: ratingJson(p.shop_rating_avg, p.shop_rating_count),
      district_bn: p.district_bn,
      district_en: p.district_en,
    },
    created_at: p.created_at,
    updated_at: p.updated_at,
  };
}

module.exports = {
  MAX_PHOTOS, RETAIL_UNITS, WHOLESALE_UNITS, KG_PER_UNIT, PUBLIC_SQL, isPublic,
  findProducts, countProducts, findProduct, productJson,
};
