// FR-17: wanted board (RFQ), like a trader calling out at the haat:
//   buyer posts "50 mon rice needed"  ->  sellers send offers (their product + price)
//   ->  buyer picks one  ->  it becomes an agreed bargain (FR-27) to order within 24 hours
const db = require('../db');
const { sendSms } = require('./sms');
const { KG_PER_UNIT } = require('./products');
const { ratingJson } = require('./reviews');

const UNITS = ['kg', 'mon', 'piece', 'litre', 'dozen'];
const WHOLE_UNITS = ['piece', 'dozen'];
const UNIT_BN = { kg: 'কেজি', piece: 'পিস', litre: 'লিটার', dozen: 'ডজন', mon: 'মণ' };
const MAX_OPEN_PER_BUYER = 10;
const DAYS_OPEN = 7; // when no "needed by" date is given

const money = (n) => Math.round(n * 100) / 100;
const num = (v) => (v === null ? null : Number(v));

class RfqError extends Error {
  constructor(status, error, extra = {}) {
    super(error);
    this.status = status;
    this.body = { error, ...extra };
  }
}
const fail = (status, error, extra) => {
  throw new RfqError(status, error, extra);
};

const isNum = (n) => typeof n === 'number' && Number.isFinite(n);
const readMoney = (v, error) => {
  const n = Number(v);
  if (!isNum(n) || n <= 0 || n > 10000000 || money(n) !== n) fail(400, error);
  return n;
};

// Old requests close by themselves
async function expireOld() {
  await db.query("UPDATE rfq_requests SET status = 'expired' WHERE status = 'open' AND expires_at < NOW()");
}

// ---------- Reading ----------

async function findRequests(where, params, limit = 50) {
  await expireOld();
  const [rows] = await db.query(
    `SELECT r.*, c.name_bn AS category_bn, c.name_en AS category_en, d.name_bn AS district_bn, d.name_en AS district_en,
            u.name AS buyer_name,
            (SELECT COUNT(*) FROM rfq_bids b WHERE b.request_id = r.id AND b.status IN ('active','chosen')) AS bid_count
     FROM rfq_requests r
     JOIN categories c ON c.id = r.category_id
     JOIN users u ON u.id = r.buyer_id
     LEFT JOIN districts d ON d.id = r.preferred_district_id
     WHERE ${where}
     ORDER BY r.id DESC
     LIMIT ?`,
    [...params, limit]
  );
  return rows;
}

function requestJson(r, userId) {
  return {
    id: r.id,
    title: r.title,
    qty: num(r.qty),
    unit: r.unit,
    category: { id: r.category_id, name_bn: r.category_bn, name_en: r.category_en },
    district: r.preferred_district_id ? { id: r.preferred_district_id, name_bn: r.district_bn, name_en: r.district_en } : null,
    needed_by: r.needed_by, // 'YYYY-MM-DD' text (see db.js)
    max_price: num(r.max_price),
    note: r.note,
    status: r.status,
    bid_count: r.bid_count,
    buyer_name: r.buyer_name ? r.buyer_name.split(/\s+/)[0] : null, // first name only, never the phone
    is_mine: Boolean(userId) && r.buyer_id === userId,
    created_at: r.created_at,
    expires_at: r.expires_at,
  };
}

// Offers on a request (cheapest first). mineOnly: just this seller's offer
async function findBids(requestId, { sellerUserId } = {}) {
  const [rows] = await db.query(
    `SELECT b.*, r.qty AS request_qty, s.shop_name, s.slug, s.verified, s.rating_avg, s.rating_count,
            d.name_bn AS district_bn, d.name_en AS district_en, p.title AS product_title,
            (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY i.id LIMIT 1) AS image
     FROM rfq_bids b
     JOIN rfq_requests r ON r.id = b.request_id
     JOIN sellers s ON s.id = b.seller_id
     JOIN districts d ON d.id = s.district_id
     JOIN products p ON p.id = b.product_id
     WHERE b.request_id = ? ${sellerUserId ? 'AND s.user_id = ?' : "AND b.status <> 'withdrawn'"}
     ORDER BY b.price ASC, b.id ASC`,
    sellerUserId ? [requestId, sellerUserId] : [requestId]
  );
  return rows.map((b) => ({
    id: b.id,
    price: num(b.price),
    total: money(Number(b.price) * Number(b.request_qty)),
    kind: b.kind,
    note: b.note,
    status: b.status,
    offer_id: b.offer_id,
    product: { id: b.product_id, title: b.product_title, image: b.image },
    shop: {
      name: b.shop_name,
      slug: b.slug,
      verified: Boolean(b.verified),
      rating: ratingJson(b.rating_avg, b.rating_count),
      district_bn: b.district_bn,
      district_en: b.district_en,
    },
    updated_at: b.updated_at,
  }));
}

// ---------- SMS ----------

async function smsSafely(phone, text) {
  try {
    await sendSms(phone, text);
  } catch (err) {
    console.error('RFQ SMS failed:', err.message); // never break the board
  }
}

// New request: tell up to 30 sellers who sell in this category (same district first)
async function tellSellers(r) {
  const [sellers] = await db.query(
    `SELECT DISTINCT u.phone, (s.district_id = ?) AS near
     FROM products p
     JOIN categories c ON c.id = p.category_id
     JOIN sellers s ON s.id = p.seller_id
     JOIN users u ON u.id = s.user_id
     WHERE p.status = 'active' AND u.suspended_at IS NULL AND u.id <> ?
       AND (c.id = ? OR c.parent_id = ?)
     ORDER BY near DESC
     LIMIT 30`,
    [r.preferred_district_id || 0, r.buyer_id, r.category_id, r.category_id]
  );
  const text = `Kheto চাহিদা: ${r.title} ${Number(r.qty)} ${UNIT_BN[r.unit]} লাগবে। অ্যাপে অফার দিন।`;
  for (const s of sellers) await smsSafely(s.phone, text);
}

// ---------- Buyer: post, close, choose ----------

async function createRequest(userId, body) {
  const b = body || {};
  const text = (v) => (typeof v === 'string' ? v.trim() : '');

  const title = text(b.title);
  if (title.length < 2 || title.length > 150) fail(400, 'INVALID_TITLE');

  const [cats] = await db.query('SELECT id FROM categories WHERE id = ?', [Number(b.category_id) || 0]);
  if (!cats[0]) fail(400, 'INVALID_CATEGORY');

  const unit = b.unit;
  if (!UNITS.includes(unit)) fail(400, 'INVALID_UNIT');
  const qty = Number(b.qty);
  if (!isNum(qty) || qty <= 0 || qty > 100000 || money(qty) !== qty) fail(400, 'INVALID_QTY');
  if (WHOLE_UNITS.includes(unit) && !Number.isInteger(qty)) fail(400, 'INVALID_QTY');

  let districtId = null;
  if (b.district_id !== undefined && b.district_id !== null && b.district_id !== '') {
    const [d] = await db.query('SELECT id FROM districts WHERE id = ?', [Number(b.district_id) || 0]);
    if (!d[0]) fail(400, 'INVALID_DISTRICT');
    districtId = d[0].id;
  }

  // "Needed by" date: from today up to 90 days ahead
  let neededBy = null;
  if (b.needed_by) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.needed_by)) fail(400, 'INVALID_DATE');
    const [[check]] = await db.query('SELECT DATEDIFF(?, CURDATE()) AS days', [b.needed_by]);
    if (check.days === null || check.days < 0 || check.days > 90) fail(400, 'INVALID_DATE');
    neededBy = b.needed_by;
  }

  const maxPrice = b.max_price === undefined || b.max_price === null || b.max_price === '' ? null : readMoney(b.max_price, 'INVALID_PRICE');
  const note = text(b.note) || null;
  if (note && note.length > 500) fail(400, 'INVALID_NOTE');

  await expireOld();
  const [[{ open }]] = await db.query("SELECT COUNT(*) AS open FROM rfq_requests WHERE buyer_id = ? AND status = 'open'", [userId]);
  if (open >= MAX_OPEN_PER_BUYER) fail(409, 'TOO_MANY_OPEN_REQUESTS');

  const [ins] = await db.query(
    `INSERT INTO rfq_requests (buyer_id, category_id, title, qty, unit, preferred_district_id, needed_by, max_price, note, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ${neededBy ? "TIMESTAMP(?, '23:59:59')" : `DATE_ADD(NOW(), INTERVAL ${DAYS_OPEN} DAY)`})`,
    [userId, cats[0].id, title, qty, unit, districtId, neededBy, maxPrice, note, ...(neededBy ? [neededBy] : [])]
  );

  const [r] = await findRequests('r.id = ?', [ins.insertId]);
  await tellSellers(r);
  return requestJson(r, userId);
}

async function ownOpenRequest(conn, userId, requestId) {
  const [rows] = await conn.query('SELECT * FROM rfq_requests WHERE id = ? FOR UPDATE', [Number(requestId) || 0]);
  const r = rows[0];
  if (!r || r.buyer_id !== userId) fail(404, 'REQUEST_NOT_FOUND');
  if (r.status !== 'open' || new Date(r.expires_at) < new Date()) fail(409, 'REQUEST_CLOSED', { status: r.status });
  return r;
}

// Buyer stops the request (no offer chosen)
async function closeRequest(userId, requestId) {
  await expireOld();
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const r = await ownOpenRequest(conn, userId, requestId);
    await conn.query("UPDATE rfq_requests SET status = 'cancelled' WHERE id = ?", [r.id]);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// Buyer picks an offer: it becomes an agreed bargain (status "accepted") for 24 hours
async function chooseBid(userId, requestId, bidId) {
  await expireOld();
  const conn = await db.getConnection();
  let offerId, sellerPhone, r, bid;
  try {
    await conn.beginTransaction();
    r = await ownOpenRequest(conn, userId, requestId);

    const [bids] = await conn.query(
      `SELECT b.*, p.retail_price, p.wholesale_price, p.stock, p.status AS product_status, u.phone, u.suspended_at
       FROM rfq_bids b JOIN products p ON p.id = b.product_id JOIN sellers s ON s.id = b.seller_id JOIN users u ON u.id = s.user_id
       WHERE b.id = ? AND b.request_id = ? AND b.status = 'active' FOR UPDATE OF b`,
      [Number(bidId) || 0, r.id]
    );
    bid = bids[0];
    if (!bid) fail(404, 'BID_NOT_FOUND');
    if (bid.product_status !== 'active' || bid.suspended_at) fail(409, 'PRODUCT_UNAVAILABLE');

    const stockNeeded = bid.kind === 'wholesale' ? Number(r.qty) * KG_PER_UNIT[r.unit] : Number(r.qty);
    if (Number(bid.stock) < stockNeeded) fail(409, 'OUT_OF_STOCK', { available: Number(bid.stock) });

    // One bargain per product at a time (FR-27)
    const [open] = await conn.query(
      "SELECT id FROM offers WHERE buyer_id = ? AND product_id = ? AND status IN ('open','accepted') AND expires_at > NOW()",
      [userId, bid.product_id]
    );
    if (open[0]) fail(409, 'OFFER_EXISTS', { offer_id: open[0].id });

    const listPrice = bid.kind === 'wholesale' ? bid.wholesale_price : bid.retail_price;
    const [ins] = await conn.query(
      `INSERT INTO offers (product_id, buyer_id, seller_id, kind, qty, unit, list_price, last_price, agreed_price, moves, turn, status, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NULL, 'accepted', DATE_ADD(NOW(), INTERVAL 24 HOUR))`,
      [bid.product_id, userId, bid.seller_id, bid.kind, r.qty, r.unit, listPrice, bid.price, bid.price]
    );
    offerId = ins.insertId;
    await conn.query(
      "INSERT INTO offer_moves (offer_id, side, action, price) VALUES (?, 'seller', 'offer', ?), (?, 'buyer', 'accept', ?)",
      [offerId, bid.price, offerId, bid.price]
    );

    await conn.query("UPDATE rfq_bids SET status = 'chosen', offer_id = ? WHERE id = ?", [offerId, bid.id]);
    await conn.query("UPDATE rfq_bids SET status = 'not_chosen' WHERE request_id = ? AND id <> ? AND status = 'active'", [r.id, bid.id]);
    await conn.query("UPDATE rfq_requests SET status = 'closed', chosen_bid_id = ? WHERE id = ?", [bid.id, r.id]);
    await conn.commit();
    sellerPhone = bid.phone;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  await smsSafely(
    sellerPhone,
    `Kheto: ক্রেতা আপনার অফার নিয়েছেন! ${r.title} ${Number(r.qty)} ${UNIT_BN[r.unit]} ৳${Number(bid.price)}/${UNIT_BN[r.unit]}। শীঘ্রই অর্ডার আসবে।`
  );
  return offerId;
}

// ---------- Seller: send, change or withdraw an offer ----------

async function placeBid(userId, requestId, body) {
  await expireOld();
  const [shops] = await db.query('SELECT id FROM sellers WHERE user_id = ?', [userId]);
  const shop = shops[0];
  if (!shop) fail(409, 'SHOP_REQUIRED');

  const [reqs] = await db.query(
    'SELECT r.*, u.phone AS buyer_phone FROM rfq_requests r JOIN users u ON u.id = r.buyer_id WHERE r.id = ?',
    [Number(requestId) || 0]
  );
  const r = reqs[0];
  if (!r) fail(404, 'REQUEST_NOT_FOUND');
  if (r.buyer_id === userId) fail(409, 'OWN_REQUEST');
  if (r.status !== 'open') fail(409, 'REQUEST_CLOSED', { status: r.status });

  const [prods] = await db.query("SELECT * FROM products WHERE id = ? AND seller_id = ? AND status = 'active'", [
    Number(body?.product_id) || 0,
    shop.id,
  ]);
  const p = prods[0];
  if (!p) fail(400, 'INVALID_PRODUCT');

  // The product must be sold in the unit the buyer asked for
  let kind, stockNeeded;
  if (p.retail_unit === r.unit) {
    kind = 'retail';
    stockNeeded = Number(r.qty);
  } else if (p.wholesale_price !== null && p.wholesale_unit === r.unit && p.retail_unit === 'kg') {
    kind = 'wholesale';
    stockNeeded = Number(r.qty) * KG_PER_UNIT[r.unit];
  } else {
    fail(400, 'UNIT_MISMATCH', { unit: r.unit });
  }
  if (Number(p.stock) < stockNeeded) fail(409, 'OUT_OF_STOCK', { available: Number(p.stock) });

  const price = readMoney(body?.price, 'INVALID_PRICE');
  if (r.max_price !== null && price > Number(r.max_price)) fail(400, 'ABOVE_MAX_PRICE', { max_price: Number(r.max_price) });

  const note = typeof body?.note === 'string' ? body.note.trim() || null : null;
  if (note && note.length > 300) fail(400, 'INVALID_NOTE');

  // New offer, or change my offer (also brings back a withdrawn one)
  await db.query(
    `INSERT INTO rfq_bids (request_id, seller_id, product_id, kind, price, note) VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE product_id = VALUES(product_id), kind = VALUES(kind), price = VALUES(price),
                             note = VALUES(note), status = 'active'`,
    [r.id, shop.id, p.id, kind, price, note]
  );

  const [shopRow] = await db.query('SELECT shop_name FROM sellers WHERE id = ?', [shop.id]);
  await smsSafely(
    r.buyer_phone,
    `Kheto: আপনার চাহিদায় (${r.title}) ${shopRow[0].shop_name} অফার দিলেন ৳${price}/${UNIT_BN[r.unit]}। অ্যাপে দেখুন।`
  );

  const [mine] = await findBids(r.id, { sellerUserId: userId });
  return mine;
}

async function withdrawBid(userId, requestId) {
  const [rows] = await db.query(
    `SELECT b.id FROM rfq_bids b JOIN sellers s ON s.id = b.seller_id JOIN rfq_requests r ON r.id = b.request_id
     WHERE b.request_id = ? AND s.user_id = ? AND b.status = 'active' AND r.status = 'open'`,
    [Number(requestId) || 0, userId]
  );
  if (!rows[0]) fail(404, 'BID_NOT_FOUND');
  await db.query("UPDATE rfq_bids SET status = 'withdrawn' WHERE id = ?", [rows[0].id]);
}

module.exports = {
  RfqError, UNITS, findRequests, requestJson, findBids, createRequest, closeRequest, chooseBid, placeBid, withdrawBid,
};
