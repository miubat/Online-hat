// FR-06: public product page (active products only)
const express = require('express');
const { findProduct, productJson } = require('../services/products');

const router = express.Router();

router.get('/:id', async (req, res) => {
  const product = await findProduct(req.params.id);
  if (!product || product.status !== 'active') return res.status(404).json({ error: 'PRODUCT_NOT_FOUND' });
  res.json({ product: productJson(product) });
});

module.exports = router;
