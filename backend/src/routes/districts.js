// FR-04: list of districts (for the shop form)
// FR-11: with how many active products each has (for district browse)
const express = require('express');
const db = require('../db');
const { deliveryFee } = require('../services/orders');
const { PUBLIC_SQL, findProducts, productJson } = require('../services/products');

const router = express.Router();

router.get('/', async (req, res) => {
  const [rows] = await db.query(
    `SELECT d.id, d.name_bn, d.name_en, d.division, d.famous_products,
            (SELECT COUNT(*) FROM products p JOIN sellers s ON s.id = p.seller_id JOIN users su ON su.id = s.user_id
             WHERE s.district_id = d.id AND p.status = 'active' AND su.suspended_at IS NULL) AS product_count
     FROM districts d ORDER BY d.division, d.name_en`
  );
  res.json({ districts: rows });
});

// FR-11: one district page. Everything on sale there, grouped by top category,
// so a buyer sees it all at once without searching.
// Each category: total count + newest few products (the rest via /api/products?district_id=&category_id=)
const PER_CATEGORY = 6;

router.get('/:id', async (req, res) => {
  const id = Number(req.params.id) || 0;
  const [rows] = await db.query('SELECT id, name_bn, name_en, division, famous_products FROM districts WHERE id = ?', [id]);
  if (!rows[0]) return res.status(404).json({ error: 'DISTRICT_NOT_FOUND' });

  // Count per top category (a Mango counts under Fruits), biggest first
  const [counts] = await db.query(
    `SELECT top.id, top.name_bn, top.name_en, COUNT(*) AS total
     FROM products p
       JOIN sellers s ON s.id = p.seller_id
       JOIN users su ON su.id = s.user_id
       JOIN categories c ON c.id = p.category_id
       JOIN categories top ON top.id = COALESCE(c.parent_id, c.id)
     WHERE s.district_id = ? AND ${PUBLIC_SQL}
     GROUP BY top.id, top.name_bn, top.name_en
     ORDER BY total DESC, top.id`,
    [id]
  );

  // Newest few products of each category
  const categories = await Promise.all(
    counts.map(async (c) => {
      const products = await findProducts(
        `s.district_id = ? AND (c.id = ? OR c.parent_id = ?) AND ${PUBLIC_SQL}`,
        [id, c.id, c.id],
        { limit: PER_CATEGORY }
      );
      return { id: c.id, name_bn: c.name_bn, name_en: c.name_en, total: c.total, products: products.map(productJson) };
    })
  );

  const total = categories.reduce((sum, c) => sum + c.total, 0);
  res.json({ district: { ...rows[0], product_count: total }, categories });
});

// FR-15: delivery fee to this district, shown at checkout before ordering
router.get('/:id/delivery-fee', async (req, res) => {
  const [rows] = await db.query('SELECT name_en FROM districts WHERE id = ?', [Number(req.params.id) || 0]);
  if (!rows[0]) return res.status(404).json({ error: 'DISTRICT_NOT_FOUND' });
  res.json({ fee: deliveryFee(rows[0].name_en) });
});

module.exports = router;
