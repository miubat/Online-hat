// FR-06/07: seller adds and edits products.
// The app shows 3 steps (photo -> name and category -> price and stock) and sends them together.
const express = require('express');
const db = require('../db');
const { imageUpload, removeUpload } = require('../services/upload');
const { MAX_PHOTOS, RETAIL_UNITS, WHOLESALE_UNITS, findProducts, findProduct, productJson } = require('../services/products');

// Mounted inside routes/seller.js, so the user is already a logged-in seller
const router = express.Router();
const photoUpload = imageUpload('products', MAX_PHOTOS).array('photos', MAX_PHOTOS);

const MAX_AMOUNT = 10000000; // upper limit for prices and quantities

const isNum = (n) => typeof n === 'number' && Number.isFinite(n);

// Reads and checks the product fields.
// On update, fields that are not sent keep their old value (old = DB row).
// sellType: the shop type (retail / wholesale / both) decides if a wholesale price is allowed or needed.
// Returns { error } or { values }.
async function readFields(body, old, sellType) {
  const has = (f) => body[f] !== undefined;
  const text = (f) => (has(f) ? String(body[f] ?? '').trim() || null : old?.[f] ?? null);
  // '' or null -> null, otherwise a number (NaN if not a number)
  const number = (f) => {
    const v = has(f) ? body[f] : old?.[f];
    return v === null || v === undefined || String(v).trim() === '' ? null : Number(v);
  };

  // Step 2: name and category
  const title = text('title');
  if (!title || title.length > 150) return { error: 'INVALID_TITLE' };

  const description = text('description');
  if (description && description.length > 2000) return { error: 'INVALID_DESCRIPTION' };

  const categoryId = has('category_id') ? Number(body.category_id) : old?.category_id;
  const [cat] = await db.query('SELECT id FROM categories WHERE id = ?', [categoryId || 0]);
  if (!cat[0]) return { error: 'INVALID_CATEGORY' };

  // Step 3: retail price and stock (FR-07)
  const retailPrice = number('retail_price');
  if (!isNum(retailPrice) || retailPrice <= 0 || retailPrice > MAX_AMOUNT) return { error: 'INVALID_RETAIL_PRICE' };

  const retailUnit = text('retail_unit');
  if (!RETAIL_UNITS.includes(retailUnit)) return { error: 'INVALID_RETAIL_UNIT' };

  const stock = number('stock');
  if (!isNum(stock) || stock < 0 || stock > MAX_AMOUNT) return { error: 'INVALID_STOCK' };

  // Optional wholesale price (FR-07). Send wholesale_price empty/null to remove it.
  let wholesalePrice = number('wholesale_price');
  let wholesaleUnit = null;
  let minQty = null;
  if (wholesalePrice !== null) {
    if (!isNum(wholesalePrice) || wholesalePrice <= 0 || wholesalePrice > MAX_AMOUNT) {
      return { error: 'INVALID_WHOLESALE_PRICE' };
    }
    wholesaleUnit = text('wholesale_unit') || 'mon';
    if (!WHOLESALE_UNITS.includes(wholesaleUnit)) return { error: 'INVALID_WHOLESALE_UNIT' };
    // mon and kg are weights, so the retail unit must be kg too (stock is counted in kg)
    if (retailUnit !== 'kg') return { error: 'WHOLESALE_NEEDS_KG' };

    minQty = number('min_wholesale_qty');
    if (!isNum(minQty) || minQty <= 0 || minQty > MAX_AMOUNT) return { error: 'INVALID_MIN_WHOLESALE_QTY' };
  }

  // Shop type rules
  if (sellType === 'retail' && wholesalePrice !== null) return { error: 'WHOLESALE_NOT_ALLOWED' };
  if (sellType === 'wholesale' && wholesalePrice === null) return { error: 'WHOLESALE_PRICE_REQUIRED' };

  // Seller can hide a product (e.g. out of season)
  const status = text('status') || 'active';
  if (!['active', 'hidden'].includes(status)) return { error: 'INVALID_STATUS' };

  // FR-27: bargaining on (default) or fixed price
  let negotiable = old ? Boolean(old.negotiable) : true;
  if (has('negotiable')) {
    const v = String(body.negotiable);
    if (v !== 'true' && v !== 'false') return { error: 'INVALID_NEGOTIABLE' };
    negotiable = v === 'true';
  }

  return {
    values: {
      title, description, category_id: categoryId,
      retail_price: retailPrice, retail_unit: retailUnit, stock,
      wholesale_price: wholesalePrice, wholesale_unit: wholesaleUnit, min_wholesale_qty: minQty,
      status,
      negotiable,
    },
  };
}

// My shop: { id, sell_type }, or null
async function myShop(userId) {
  const [rows] = await db.query('SELECT id, sell_type FROM sellers WHERE user_id = ?', [userId]);
  return rows[0] || null;
}

// My product row (null if missing or someone else's)
async function myProductRow(userId, productId) {
  const [rows] = await db.query(
    'SELECT p.* FROM products p JOIN sellers s ON s.id = p.seller_id WHERE p.id = ? AND s.user_id = ?',
    [Number(productId) || 0, userId]
  );
  return rows[0] || null;
}

async function savePhotos(productId, urls) {
  for (const url of urls) {
    await db.query('INSERT INTO product_images (product_id, url) VALUES (?, ?)', [productId, url]);
  }
}

// List my products (active and hidden)
router.get('/', async (req, res) => {
  const products = await findProducts('s.user_id = ?', [req.user.id]);
  res.json({ products: products.map(productJson) });
});

// One of my products
router.get('/:id', async (req, res) => {
  if (!(await myProductRow(req.user.id, req.params.id))) return res.status(404).json({ error: 'PRODUCT_NOT_FOUND' });
  res.json({ product: productJson(await findProduct(req.params.id)) });
});

// Add a product: multipart form with 1-5 "photos" files and the fields
router.post('/', photoUpload, async (req, res) => {
  const photos = (req.files || []).map((f) => `/uploads/products/${f.filename}`);
  const fail = (status, error) => {
    photos.forEach(removeUpload); // don't keep photos of a failed save
    return res.status(status).json({ error });
  };

  const shop = await myShop(req.user.id);
  if (!shop) return fail(409, 'SHOP_REQUIRED');
  if (!photos.length) return fail(400, 'PHOTO_REQUIRED'); // step 1

  const { error, values } = await readFields(req.body || {}, null, shop.sell_type);
  if (error) return fail(400, error);

  const [ins] = await db.query('INSERT INTO products SET ?', [{ ...values, seller_id: shop.id }]);
  await savePhotos(ins.insertId, photos);

  res.status(201).json({ product: productJson(await findProduct(ins.insertId)) });
});

// Edit a product: JSON, or multipart form to also add more "photos"
router.put('/:id', photoUpload, async (req, res) => {
  const photos = (req.files || []).map((f) => `/uploads/products/${f.filename}`);
  const fail = (status, error) => {
    photos.forEach(removeUpload);
    return res.status(status).json({ error });
  };

  const old = await myProductRow(req.user.id, req.params.id);
  if (!old) return fail(404, 'PRODUCT_NOT_FOUND');

  const [[{ count }]] = await db.query('SELECT COUNT(*) AS count FROM product_images WHERE product_id = ?', [old.id]);
  if (count + photos.length > MAX_PHOTOS) return fail(400, 'TOO_MANY_PHOTOS');

  const { error, values } = await readFields(req.body || {}, old, (await myShop(req.user.id)).sell_type);
  if (error) return fail(400, error);

  await db.query('UPDATE products SET ? WHERE id = ?', [values, old.id]);
  await savePhotos(old.id, photos);

  res.json({ product: productJson(await findProduct(old.id)) });
});

// Remove one photo (a product must keep at least one)
router.delete('/:id/images/:imageId', async (req, res) => {
  const product = await myProductRow(req.user.id, req.params.id);
  if (!product) return res.status(404).json({ error: 'PRODUCT_NOT_FOUND' });

  const [images] = await db.query('SELECT id, url FROM product_images WHERE product_id = ?', [product.id]);
  const image = images.find((i) => i.id === Number(req.params.imageId));
  if (!image) return res.status(404).json({ error: 'IMAGE_NOT_FOUND' });
  if (images.length === 1) return res.status(409).json({ error: 'LAST_PHOTO' });

  await db.query('DELETE FROM product_images WHERE id = ?', [image.id]);
  removeUpload(image.url);

  res.json({ product: productJson(await findProduct(product.id)) });
});

module.exports = router;
