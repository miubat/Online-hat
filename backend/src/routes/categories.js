// FR-06: category list as a tree (top level with their sub-categories)
// FR-11: with active product counts; a top category counts its sub-categories too
const express = require('express');
const db = require('../db');

const router = express.Router();

router.get('/', async (req, res) => {
  const [rows] = await db.query(
    `SELECT c.id, c.name_bn, c.name_en, c.parent_id,
            (SELECT COUNT(*) FROM products p JOIN sellers s ON s.id = p.seller_id JOIN users su ON su.id = s.user_id
             WHERE p.category_id = c.id AND p.status = 'active' AND su.suspended_at IS NULL) AS product_count
     FROM categories c ORDER BY c.id`
  );
  const top = rows.filter((c) => c.parent_id === null);
  const categories = top.map((c) => {
    const children = rows.filter((k) => k.parent_id === c.id);
    const childCount = children.reduce((sum, k) => sum + k.product_count, 0);
    return { ...c, product_count: c.product_count + childCount, children };
  });
  res.json({ categories });
});

module.exports = router;
