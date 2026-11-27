// FR-15/16: buyer checks out the cart (kept on the phone) with Cash on Delivery.
// One order per seller. Prices come from the database, never from the phone.
// FR-19: buyer can cancel while the order is still pending.
// FR-21: buyer reviews items after delivery.
// FR-28: an item can be bought at the wholesale price (e.g. 5 mon, at least the minimum).
// FR-27: an item can be an agreed bargain { offer_id }: its qty and price come from the offer.
const express = require('express');
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { normalizePhone } = require('../services/phone');
const { deliveryFee, money, findOrders, orderJson, changeStatus } = require('../services/orders');
const { notifyOrder } = require('../services/notify');
const { addReview } = require('../services/reviews');
const { KG_PER_UNIT } = require('../services/products');

const router = express.Router();

// Buyers order; a seller can also buy
router.use(requireAuth, requireRole('buyer', 'seller'));

const MAX_ITEMS = 50;
const MAX_QTY = 10000;
const WHOLE_UNITS = ['piece', 'dozen']; // can't buy 1.5 pieces

// A checkout problem: becomes an error response with this status and body
class OrderError extends Error {
  constructor(status, body) {
    super(body.error);
    this.status = status;
    this.body = body;
  }
}
const fail = (status, error, extra = {}) => {
  throw new OrderError(status, { error, ...extra });
};

// Reads the cart: [{ product_id, qty, kind: 'retail' | 'wholesale' }]
// -> Map(productId => { qty, kind })
function readItems(items) {
  if (!Array.isArray(items) || items.length < 1 || items.length > MAX_ITEMS) fail(400, 'INVALID_ITEMS');

  const wanted = new Map();
  for (const item of items) {
    // Agreed bargain: filled in from the offer later (see loadOffers)
    if (item?.offer_id !== undefined) {
      const offerId = Number(item.offer_id);
      if (!Number.isInteger(offerId) || offerId < 1) fail(400, 'INVALID_ITEMS');
      wanted.set(`offer:${offerId}`, { offerId });
      continue;
    }
    const id = Number(item?.product_id);
    const qty = Number(item?.qty);
    const kind = item?.kind ?? 'retail';
    if (!Number.isInteger(id) || id < 1) fail(400, 'INVALID_ITEMS');
    if (kind !== 'retail' && kind !== 'wholesale') fail(400, 'INVALID_ITEMS', { product_id: id });
    // more than 0, at most 2 decimals (e.g. 2.5 kg)
    if (!Number.isFinite(qty) || qty <= 0 || qty > MAX_QTY || money(qty) !== qty) fail(400, 'INVALID_QTY', { product_id: id });
    if (wanted.has(id)) fail(400, 'DUPLICATE_ITEM', { product_id: id });
    wanted.set(id, { qty, kind });
  }
  return wanted;
}

// FR-27: swaps each { offerId } for the product, qty, kind and agreed price.
// The offer rows are locked, so one bargain can't be ordered twice.
async function loadOffers(conn, wanted, userId) {
  const result = new Map();
  for (const [key, item] of wanted) {
    if (!item.offerId) {
      if (result.has(key)) fail(400, 'DUPLICATE_ITEM', { product_id: key }); // same product as a bargain
      result.set(key, item);
      continue;
    }
    const [rows] = await conn.query(
      "SELECT * FROM offers WHERE id = ? AND buyer_id = ? FOR UPDATE",
      [item.offerId, userId]
    );
    const offer = rows[0];
    if (!offer) fail(404, 'OFFER_NOT_FOUND', { offer_id: item.offerId });
    if (offer.status !== 'accepted' || new Date(offer.expires_at) < new Date()) {
      fail(409, 'OFFER_NOT_AGREED', { offer_id: item.offerId, status: offer.status });
    }
    if (result.has(offer.product_id)) fail(400, 'DUPLICATE_ITEM', { product_id: offer.product_id });
    result.set(offer.product_id, {
      qty: Number(offer.qty),
      kind: offer.kind,
      offerId: offer.id,
      agreedPrice: Number(offer.agreed_price),
    });
  }
  return result;
}

// Works out one cart line from the locked product row:
// unit, price per unit, and how much stock it takes (in the retail unit)
function priceLine(product, { qty, kind, agreedPrice, offerId }) {
  if (kind === 'wholesale') {
    if (product.wholesale_price === null) fail(409, 'WHOLESALE_NOT_AVAILABLE', { product_id: product.id });
    // The minimum does not apply to an agreed deal: the seller already said yes to this qty
    const minQty = Number(product.min_wholesale_qty);
    if (agreedPrice === undefined && qty < minQty) fail(400, 'BELOW_MIN_QTY', { product_id: product.id, min_qty: minQty });
    const kgPerUnit = KG_PER_UNIT[product.wholesale_unit];
    if (!kgPerUnit || product.retail_unit !== 'kg') fail(409, 'WHOLESALE_NOT_AVAILABLE', { product_id: product.id });
    const price = agreedPrice ?? Number(product.wholesale_price);
    return { kind, qty, unit: product.wholesale_unit, price, stockQty: money(qty * kgPerUnit), offerId };
  }

  if (WHOLE_UNITS.includes(product.retail_unit) && !Number.isInteger(qty)) fail(400, 'INVALID_QTY', { product_id: product.id });
  return { kind, qty, unit: product.retail_unit, price: agreedPrice ?? Number(product.retail_price), stockQty: qty, offerId };
}

// Reads the delivery address; returns the clean values and the district name
async function readAddress(address) {
  const a = address || {};
  const text = (v) => (typeof v === 'string' ? v.trim() : '');

  const name = text(a.name);
  if (!name || name.length > 100) fail(400, 'INVALID_NAME');

  const phone = normalizePhone(a.phone);
  if (!phone) fail(400, 'INVALID_PHONE');

  const [districts] = await db.query('SELECT id, name_en FROM districts WHERE id = ?', [Number(a.district_id) || 0]);
  if (!districts[0]) fail(400, 'INVALID_DISTRICT');

  const upazila = text(a.upazila) || null;
  if (upazila && upazila.length > 50) fail(400, 'INVALID_UPAZILA');

  const details = text(a.details);
  if (details.length < 5 || details.length > 255) fail(400, 'INVALID_ADDRESS');

  return {
    district: districts[0],
    values: { ship_name: name, ship_phone: phone, ship_district_id: districts[0].id, ship_upazila: upazila, ship_address: details },
  };
}

// Place the order.
// Body: { items: [{ product_id, qty, kind }], address: { name, phone, district_id, upazila, details }, payment_method: 'cod' }
router.post('/', async (req, res) => {
  const body = req.body || {};
  const conn = await db.getConnection();

  try {
    // 1. Check the input
    const cartItems = readItems(body.items);
    const paymentMethod = body.payment_method ?? 'cod';
    if (paymentMethod !== 'cod') fail(400, 'INVALID_PAYMENT_METHOD'); // bKash/Nagad come in Version 2
    const { district, values: address } = await readAddress(body.address);

    // 2. Lock the products, so two buyers can't buy the same last item
    await conn.beginTransaction();
    const wanted = await loadOffers(conn, cartItems, req.user.id);
    const [products] = await conn.query(
      `SELECT p.id, p.seller_id, p.title, p.retail_price, p.retail_unit, p.stock, p.status,
              p.wholesale_price, p.wholesale_unit, p.min_wholesale_qty,
              s.user_id AS owner_id, su.suspended_at AS seller_suspended_at
       FROM products p JOIN sellers s ON s.id = p.seller_id JOIN users su ON su.id = s.user_id
       WHERE p.id IN (?) FOR UPDATE OF p`, // lock only the product rows
      [[...wanted.keys()]]
    );

    // 3. Check each product and group the cart by seller
    const bySeller = new Map(); // sellerId => [{ product, line }]
    for (const [id, item] of wanted) {
      const product = products.find((p) => p.id === id);
      if (!product || product.status !== 'active' || product.seller_suspended_at) {
        fail(409, 'PRODUCT_UNAVAILABLE', { product_id: id });
      }
      if (product.owner_id === req.user.id) fail(409, 'OWN_PRODUCT', { product_id: id });

      const line = priceLine(product, item);
      // "available" is in the retail unit (e.g. kg), like the product page shows
      if (Number(product.stock) < line.stockQty) fail(409, 'OUT_OF_STOCK', { product_id: id, available: Number(product.stock) });

      if (!bySeller.has(product.seller_id)) bySeller.set(product.seller_id, []);
      bySeller.get(product.seller_id).push({ product, line });
    }

    // 4. Save one order per seller and take the items out of stock
    const fee = deliveryFee(district.name_en);
    const orderIds = [];
    for (const [sellerId, lines] of bySeller) {
      const subtotal = money(lines.reduce((sum, l) => sum + money(l.line.price * l.line.qty), 0));
      const [ins] = await conn.query('INSERT INTO orders SET ?', [{
        buyer_id: req.user.id,
        seller_id: sellerId,
        type: lines.some((l) => l.line.kind === 'wholesale') ? 'wholesale' : 'retail',
        subtotal,
        delivery_fee: fee,
        total: money(subtotal + fee),
        payment_method: paymentMethod,
        ...address,
      }]);

      for (const { product, line } of lines) {
        await conn.query('INSERT INTO order_items SET ?', [{
          order_id: ins.insertId,
          product_id: product.id,
          kind: line.kind,
          title: product.title,
          qty: line.qty,
          stock_qty: line.stockQty,
          unit: line.unit,
          price: line.price,
        }]);
        await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [line.stockQty, product.id]);
        // FR-27: the bargain is used up
        if (line.offerId) {
          await conn.query("UPDATE offers SET status = 'ordered', order_id = ? WHERE id = ?", [ins.insertId, line.offerId]);
        }
      }
      orderIds.push(ins.insertId);
    }

    await conn.commit();

    // FR-20: SMS to seller and buyer for each order
    for (const id of orderIds) await notifyOrder(id, 'placed');

    const orders = (await findOrders('o.id IN (?)', [orderIds])).map(orderJson);
    const grandTotal = money(orders.reduce((sum, o) => sum + o.total, 0));
    res.status(201).json({ orders, grand_total: grandTotal });
  } catch (err) {
    await conn.rollback(); // nothing is saved if any step fails
    if (err instanceof OrderError) return res.status(err.status).json(err.body);
    throw err;
  } finally {
    conn.release();
  }
});

// My orders, newest first
router.get('/', async (req, res) => {
  const orders = await findOrders('o.buyer_id = ?', [req.user.id]);
  res.json({ orders: orders.map(orderJson) });
});

// One of my orders
router.get('/:id', async (req, res) => {
  const [order] = await findOrders('o.id = ? AND o.buyer_id = ?', [Number(req.params.id) || 0, req.user.id]);
  if (!order) return res.status(404).json({ error: 'ORDER_NOT_FOUND' });
  res.json({ order: orderJson(order) });
});

// Cancel my order, only before the seller confirms it. Reason is optional.
router.post('/:id/cancel', async (req, res) => {
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 255) || null : null;

  const result = await changeStatus(
    req.params.id,
    { sql: 'o.buyer_id = ?', value: req.user.id },
    'cancelled',
    { cancelled_by: 'buyer', cancel_reason: reason },
    ['pending'] // after confirm, the buyer must ask the seller
  );
  if (result.error) {
    const { status, ...body } = result;
    return res.status(status).json(body);
  }
  res.json(result);
});

// FR-21: rate one product of my delivered order. Body: { product_id, rating: 1-5, comment }
router.post('/:id/reviews', async (req, res) => {
  const body = req.body || {};
  const rating = body.rating;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ error: 'INVALID_RATING' });

  let comment = null;
  if (body.comment !== undefined && body.comment !== null) {
    comment = typeof body.comment === 'string' ? body.comment.trim() || null : '';
    if (comment === '' || (comment && comment.length > 500)) return res.status(400).json({ error: 'INVALID_COMMENT' });
  }

  const result = await addReview(req.user.id, Number(req.params.id) || 0, Number(body.product_id) || 0, rating, comment);
  if (result.error) return res.status(result.status).json({ error: result.error });
  res.status(201).json({ review: result.review });
});

module.exports = router;
