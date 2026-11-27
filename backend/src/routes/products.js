// Public product pages for buyers (active products only)
//   FR-11: browse by district and category
//   FR-12: search in Bangla and English
//   FR-13: filter by price, retail/wholesale, verified shop, shop rating
//   FR-21: product reviews
//   FR-23: featured filter; suspended sellers are hidden
const express = require('express');
const { PUBLIC_SQL, isPublic, findProducts, countProducts, findProduct, productJson } = require('../services/products');
const { searchSql } = require('../services/search');
const { findReviews } = require('../services/reviews');

const router = express.Router();

const SORTS = {
  newest: 'p.id DESC',
  price_asc: 'p.retail_price ASC, p.id DESC',
  price_desc: 'p.retail_price DESC, p.id DESC',
};

// Search looks in: product name, category (and its parent), shop name, district
const SEARCH_FIELDS = ['p.title', 'c.name_bn', 'c.name_en', 'pc.name_bn', 'pc.name_en', 's.shop_name', 'd.name_bn', 'd.name_en'];

// A bad query value. Used with throw, caught below as a 400.
class BadQuery extends Error {}

// Reads one query value: undefined if not sent, else must match the pattern
function param(query, name, pattern) {
  const v = query[name];
  if (v === undefined || v === '') return undefined;
  if (typeof v !== 'string' || !pattern.test(v)) throw new BadQuery(name);
  return v;
}

const WHOLE = /^\d{1,9}$/;
const MONEY = /^\d{1,8}(\.\d{1,2})?$/;

// GET /api/products?q=gur&district_id=35&category_id=1&type=wholesale
//   &min_price=100&max_price=500&verified=true&min_rating=4&shop=natore-gur&sort=price_asc&page=1&limit=20
router.get('/', async (req, res) => {
  const where = [PUBLIC_SQL];
  const params = [];
  const add = (sql, ...values) => {
    where.push(sql);
    params.push(...values);
  };

  let page, limit, sort;
  try {
    const q = req.query;

    // FR-11: browse
    const districtId = param(q, 'district_id', WHOLE);
    if (districtId) add('s.district_id = ?', Number(districtId));

    // A top category (e.g. Fruits) also shows its sub-categories (Mango, Lychee...)
    const categoryId = param(q, 'category_id', WHOLE);
    if (categoryId) add('(c.id = ? OR c.parent_id = ?)', Number(categoryId), Number(categoryId));

    const shop = param(q, 'shop', /^[a-z0-9-]{1,60}$/i);
    if (shop) add('s.slug = ?', shop.toLowerCase());

    // FR-12: search
    const text = param(q, 'q', /^[\s\S]{1,100}$/);
    if (text) {
      const search = searchSql(text.trim(), SEARCH_FIELDS);
      search.where.forEach((w) => where.push(w));
      params.push(...search.params);
    }

    // FR-13: filters
    const minPrice = param(q, 'min_price', MONEY);
    if (minPrice) add('p.retail_price >= ?', Number(minPrice));

    const maxPrice = param(q, 'max_price', MONEY);
    if (maxPrice) add('p.retail_price <= ?', Number(maxPrice));

    // Every product has a retail price, so only "wholesale" narrows the list
    const type = param(q, 'type', /^(retail|wholesale)$/);
    if (type === 'wholesale') add('p.wholesale_price IS NOT NULL');

    if (param(q, 'verified', /^(true|false)$/) === 'true') add('s.verified = TRUE');

    // FR-23: home page "featured" products
    if (param(q, 'featured', /^(true|false)$/) === 'true') add('p.featured = TRUE');

    // Shop rating at least this (1 to 5, e.g. 4 or 4.5). Shops without reviews are left out.
    const minRating = param(q, 'min_rating', /^[1-5](\.\d)?$/);
    if (minRating) add('s.rating_avg >= ?', Number(minRating));

    sort = SORTS[param(q, 'sort', /^(newest|price_asc|price_desc)$/) || 'newest'];
    page = Number(param(q, 'page', WHOLE) || 1);
    limit = Number(param(q, 'limit', WHOLE) || 20);
    if (page < 1) throw new BadQuery('page');
    if (limit < 1 || limit > 50) throw new BadQuery('limit');
  } catch (err) {
    if (err instanceof BadQuery) return res.status(400).json({ error: 'INVALID_QUERY', field: err.message });
    throw err;
  }

  const whereSql = where.join(' AND ');
  const [products, total] = await Promise.all([
    findProducts(whereSql, params, { orderBy: sort, limit, offset: (page - 1) * limit }),
    countProducts(whereSql, params),
  ]);

  res.json({ products: products.map(productJson), page, limit, total });
});

// FR-06: one product page
router.get('/:id', async (req, res) => {
  const product = await findProduct(req.params.id);
  if (!product || !isPublic(product)) return res.status(404).json({ error: 'PRODUCT_NOT_FOUND' });
  res.json({ product: productJson(product) });
});

// FR-21: reviews of one product, newest first
router.get('/:id/reviews', async (req, res) => {
  const product = await findProduct(req.params.id);
  if (!product || !isPublic(product)) return res.status(404).json({ error: 'PRODUCT_NOT_FOUND' });
  const reviews = await findReviews('r.product_id = ?', [product.id]);
  res.json({ rating: productJson(product).rating, reviews });
});

module.exports = router;
