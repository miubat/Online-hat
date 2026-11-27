// FR-04: list of districts (for the shop form)
// FR-11: with how many active products each has (for district browse)
const express = require('express');
const db = require('../db');
const { deliveryFee } = require('../services/orders');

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

// FR-15: delivery fee to this district, shown at checkout before ordering
router.get('/:id/delivery-fee', async (req, res) => {
  const [rows] = await db.query('SELECT name_en FROM districts WHERE id = ?', [Number(req.params.id) || 0]);
  if (!rows[0]) return res.status(404).json({ error: 'DISTRICT_NOT_FOUND' });
  res.json({ fee: deliveryFee(rows[0].name_en) });
});

module.exports = router;
