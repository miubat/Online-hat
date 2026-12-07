// FR-04: public shop page by its link, e.g. GET /api/shops/natore-gur
const express = require('express');
const { findShop } = require('../services/shops');
const { findReviews } = require('../services/reviews');

const router = express.Router();

router.get('/:slug', async (req, res) => {
  const shop = await findShop('slug', String(req.params.slug).toLowerCase());
  if (!shop || shop.suspended) return res.status(404).json({ error: 'SHOP_NOT_FOUND' }); // FR-23: suspended shops are hidden
  res.json({ shop });
});

// FR-21: all reviews of a shop, newest first
router.get('/:slug/reviews', async (req, res) => {
  const shop = await findShop('slug', String(req.params.slug).toLowerCase());
  if (!shop || shop.suspended) return res.status(404).json({ error: 'SHOP_NOT_FOUND' }); // FR-23: suspended shops are hidden
  const reviews = await findReviews('r.seller_id = ?', [shop.id]);
  res.json({ rating: shop.rating, reviews });
});

module.exports = router;
