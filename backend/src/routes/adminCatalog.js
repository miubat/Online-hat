// FR-23: admin manages categories, districts and featured products.
// Mounted inside routes/admin.js, so the user is already a logged-in admin.
const express = require('express');
const db = require('../db');
const { findProduct, productJson } = require('../services/products');

const router = express.Router();

// Trimmed name, 1-50 letters; null if bad
function name(value) {
  const t = typeof value === 'string' ? value.trim() : '';
  return t && t.length <= 50 ? t : null;
}

async function findCategory(id) {
  const [rows] = await db.query('SELECT id, name_bn, name_en, parent_id FROM categories WHERE id = ?', [Number(id) || 0]);
  return rows[0] || null;
}

// Add a category. Body: { name_bn, name_en, parent_id? } (parent must be a top category)
router.post('/categories', async (req, res) => {
  const body = req.body || {};
  const nameBn = name(body.name_bn);
  const nameEn = name(body.name_en);
  if (!nameBn || !nameEn) return res.status(400).json({ error: 'INVALID_NAME' });

  let parentId = null;
  if (body.parent_id !== undefined && body.parent_id !== null) {
    const parent = await findCategory(body.parent_id);
    // Only two levels: Sweeteners -> Gur, never deeper
    if (!parent || parent.parent_id !== null) return res.status(400).json({ error: 'INVALID_PARENT' });
    parentId = parent.id;
  }

  try {
    const [ins] = await db.query('INSERT INTO categories (name_bn, name_en, parent_id) VALUES (?, ?, ?)', [
      nameBn,
      nameEn,
      parentId,
    ]);
    res.status(201).json({ category: await findCategory(ins.insertId) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'CATEGORY_EXISTS' });
    throw err;
  }
});

// Rename a category. Body: { name_bn?, name_en? }
router.put('/categories/:id', async (req, res) => {
  const category = await findCategory(req.params.id);
  if (!category) return res.status(404).json({ error: 'CATEGORY_NOT_FOUND' });

  const body = req.body || {};
  const nameBn = body.name_bn === undefined ? category.name_bn : name(body.name_bn);
  const nameEn = body.name_en === undefined ? category.name_en : name(body.name_en);
  if (!nameBn || !nameEn) return res.status(400).json({ error: 'INVALID_NAME' });

  try {
    await db.query('UPDATE categories SET name_bn = ?, name_en = ? WHERE id = ?', [nameBn, nameEn, category.id]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'CATEGORY_EXISTS' });
    throw err;
  }
  res.json({ category: await findCategory(category.id) });
});

// Delete a category, only if no products and no sub-categories use it
router.delete('/categories/:id', async (req, res) => {
  const category = await findCategory(req.params.id);
  if (!category) return res.status(404).json({ error: 'CATEGORY_NOT_FOUND' });

  const [[{ used }]] = await db.query(
    `SELECT (SELECT COUNT(*) FROM products WHERE category_id = ?) +
            (SELECT COUNT(*) FROM categories WHERE parent_id = ?) AS used`,
    [category.id, category.id]
  );
  if (used > 0) return res.status(409).json({ error: 'CATEGORY_IN_USE' });

  await db.query('DELETE FROM categories WHERE id = ?', [category.id]);
  res.json({ deleted: true });
});

// District's famous products text, e.g. "আম, রেশম". Body: { famous_products } (null to clear)
router.put('/districts/:id', async (req, res) => {
  const [rows] = await db.query('SELECT id FROM districts WHERE id = ?', [Number(req.params.id) || 0]);
  if (!rows[0]) return res.status(404).json({ error: 'DISTRICT_NOT_FOUND' });

  const value = req.body?.famous_products;
  const text = typeof value === 'string' ? value.trim() || null : value === null ? null : undefined;
  if (text === undefined || (text && text.length > 255)) return res.status(400).json({ error: 'INVALID_FAMOUS_PRODUCTS' });

  await db.query('UPDATE districts SET famous_products = ? WHERE id = ?', [text, rows[0].id]);
  const [updated] = await db.query('SELECT id, name_bn, name_en, division, famous_products FROM districts WHERE id = ?', [
    rows[0].id,
  ]);
  res.json({ district: updated[0] });
});

// Featured products for the home page
async function setFeatured(req, res, featured) {
  const product = await findProduct(req.params.id);
  if (!product) return res.status(404).json({ error: 'PRODUCT_NOT_FOUND' });

  await db.query('UPDATE products SET featured = ? WHERE id = ?', [featured, product.id]);
  res.json({ product: productJson(await findProduct(product.id)) });
}
router.post('/products/:id/feature', (req, res) => setFeatured(req, res, true));
router.post('/products/:id/unfeature', (req, res) => setFeatured(req, res, false));

module.exports = router;
