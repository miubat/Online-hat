// FR-04: list of districts (for the shop form and district browse)
const express = require('express');
const db = require('../db');

const router = express.Router();

router.get('/', async (req, res) => {
  const [rows] = await db.query(
    'SELECT id, name_bn, name_en, division, famous_products FROM districts ORDER BY division, name_en'
  );
  res.json({ districts: rows });
});

module.exports = router;
