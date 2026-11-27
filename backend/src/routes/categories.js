// FR-06: category list as a tree (top level with their sub-categories)
const express = require('express');
const db = require('../db');

const router = express.Router();

router.get('/', async (req, res) => {
  const [rows] = await db.query('SELECT id, name_bn, name_en, parent_id FROM categories ORDER BY id');
  const top = rows.filter((c) => c.parent_id === null);
  const categories = top.map((c) => ({ ...c, children: rows.filter((k) => k.parent_id === c.id) }));
  res.json({ categories });
});

module.exports = router;
