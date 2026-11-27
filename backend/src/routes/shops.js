// FR-04: public shop page by its link, e.g. GET /api/shops/natore-gur
const express = require('express');
const { findShop } = require('../services/shops');

const router = express.Router();

router.get('/:slug', async (req, res) => {
  const shop = await findShop('slug', String(req.params.slug).toLowerCase());
  if (!shop) return res.status(404).json({ error: 'SHOP_NOT_FOUND' });
  res.json({ shop });
});

module.exports = router;
