// FR-27: bargaining (dordam) like a village haat.
//   1. Buyer offers a price (lower than the seller's, at least half of it)
//   2. Seller says yes, no, or a counter price (higher than the buyer's)
//   3. Buyer says yes, no, or one last price (between the two)
//   4. Seller says yes or no
// Each side has 24 hours to answer. After "yes" the buyer has 24 hours to order.
const db = require('../db');
const { sendSms } = require('./sms');
const { KG_PER_UNIT } = require('./products');

const MAX_MOVES = 3;
const HOURS_TO_ANSWER = 24;
const WHOLE_UNITS = ['piece', 'dozen'];
const UNIT_BN = { kg: 'কেজি', piece: 'পিস', litre: 'লিটার', dozen: 'ডজন', mon: 'মণ' };

const money = (n) => Math.round(n * 100) / 100;
const num = (v) => (v === null ? null : Number(v));

// A bargaining problem: the route turns it into an error response
class OfferError extends Error {
  constructor(status, error, extra = {}) {
    super(error);
    this.status = status;
    this.body = { error, ...extra };
  }
}
const fail = (status, error, extra) => {
  throw new OfferError(status, error, extra);
};

// A price must be more than 0 with at most 2 decimals
function readPrice(value) {
  const price = Number(value);
  if (!Number.isFinite(price) || price <= 0 || price > 10000000 || money(price) !== price) fail(400, 'INVALID_PRICE');
  return price;
}

// Old offers run out: no answer (or no order) within the time
async function expireOld() {
  await db.query("UPDATE offers SET status = 'expired', turn = NULL WHERE status IN ('open','accepted') AND expires_at < NOW()");
}

// ---------- Reading ----------

async function findOffers(where, params) {
  await expireOld();
  const [rows] = await db.query(
    `SELECT f.*, p.title, s.shop_name, s.slug, s.user_id AS seller_user_id, bu.name AS buyer_name,
            (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY i.id LIMIT 1) AS image
     FROM offers f
     JOIN products p ON p.id = f.product_id
     JOIN sellers s ON s.id = f.seller_id
     JOIN users bu ON bu.id = f.buyer_id
     WHERE ${where}
     ORDER BY f.updated_at DESC, f.id DESC
     LIMIT 100`,
    params
  );
  if (!rows.length) return [];

  const [moves] = await db.query(
    'SELECT offer_id, side, action, price, created_at FROM offer_moves WHERE offer_id IN (?) ORDER BY id',
    [rows.map((r) => r.id)]
  );
  return rows.map((r) => ({ ...r, moves_list: moves.filter((m) => m.offer_id === r.id) }));
}

// Clean JSON, seen by one side ("buyer" or "seller")
function offerJson(f, side) {
  const myTurn = f.status === 'open' && f.turn === side;
  return {
    id: f.id,
    status: f.status,
    kind: f.kind,
    qty: num(f.qty),
    unit: f.unit,
    list_price: num(f.list_price),
    last_price: num(f.last_price),
    agreed_price: num(f.agreed_price),
    product: { id: f.product_id, title: f.title, image: f.image },
    shop: { name: f.shop_name, slug: f.slug },
    buyer_name: f.buyer_name ? f.buyer_name.split(/\s+/)[0] : null, // first name only
    side, // which side is looking
    turn: f.status === 'open' ? f.turn : null,
    my_turn: myTurn,
    can_counter: myTurn && f.moves < MAX_MOVES,
    moves: f.moves_list.map((m) => ({ side: m.side, action: m.action, price: num(m.price), at: m.created_at })),
    order_id: f.order_id,
    expires_at: f.expires_at,
    created_at: f.created_at,
  };
}

// ---------- SMS to the other side ----------

async function notify(offerId, event) {
  try {
    const [rows] = await db.query(
      `SELECT f.qty, f.unit, f.last_price, f.agreed_price, p.title, bu.phone AS buyer_phone, su.phone AS seller_phone
       FROM offers f JOIN products p ON p.id = f.product_id JOIN users bu ON bu.id = f.buyer_id
       JOIN sellers s ON s.id = f.seller_id JOIN users su ON su.id = s.user_id WHERE f.id = ?`,
      [offerId]
    );
    const f = rows[0];
    const unit = UNIT_BN[f.unit] || f.unit;
    const price = Number(f.agreed_price ?? f.last_price);
    const messages = {
      offer: [f.seller_phone, `Kheto দরদাম: ${f.title} ${Number(f.qty)} ${unit}, ক্রেতা চান ৳${price}/${unit}। অ্যাপে উত্তর দিন।`],
      seller_counter: [f.buyer_phone, `Kheto দরদাম: বিক্রেতা ${f.title} এর দাম বললেন ৳${price}/${unit}। অ্যাপে উত্তর দিন।`],
      buyer_counter: [f.seller_phone, `Kheto দরদাম: ক্রেতা ${f.title} এর শেষ দাম বললেন ৳${price}/${unit}।`],
      seller_accept: [f.buyer_phone, `Kheto: দরদাম মিলেছে! ${f.title} ৳${price}/${unit}। ২৪ ঘণ্টার মধ্যে অর্ডার করুন।`],
      buyer_accept: [f.seller_phone, `Kheto: ক্রেতা ${f.title} ৳${price}/${unit} দামে রাজি। অর্ডার আসছে।`],
      seller_reject: [f.buyer_phone, `Kheto: ${f.title} এর দরদাম হয়নি। অন্য দোকানও দেখুন।`],
      buyer_reject: [f.seller_phone, `Kheto: ক্রেতা ${f.title} এর দরদাম বাদ দিয়েছেন।`],
    };
    const [phone, text] = messages[event];
    await sendSms(phone, text);
  } catch (err) {
    console.error(`SMS for offer ${offerId} (${event}) failed:`, err.message); // never break the bargain
  }
}

// ---------- Start a bargain (buyer) ----------

async function createOffer(userId, body) {
  const productId = Number(body?.product_id) || 0;
  const kind = body?.kind ?? 'retail';
  const qty = Number(body?.qty);
  if (kind !== 'retail' && kind !== 'wholesale') fail(400, 'INVALID_KIND');
  if (!Number.isFinite(qty) || qty <= 0 || qty > 10000 || money(qty) !== qty) fail(400, 'INVALID_QTY');
  const price = readPrice(body?.price);

  await expireOld();
  const [rows] = await db.query(
    `SELECT p.*, s.user_id AS owner_id, su.suspended_at
     FROM products p JOIN sellers s ON s.id = p.seller_id JOIN users su ON su.id = s.user_id WHERE p.id = ?`,
    [productId]
  );
  const p = rows[0];
  if (!p || p.status !== 'active' || p.suspended_at) fail(404, 'PRODUCT_NOT_FOUND');
  if (p.owner_id === userId) fail(409, 'OWN_PRODUCT');
  if (!p.negotiable) fail(409, 'FIXED_PRICE');

  // Price, unit and stock need, like at checkout (FR-28)
  let listPrice, unit, stockQty;
  if (kind === 'wholesale') {
    if (p.wholesale_price === null || p.retail_unit !== 'kg') fail(409, 'WHOLESALE_NOT_AVAILABLE');
    if (qty < Number(p.min_wholesale_qty)) fail(400, 'BELOW_MIN_QTY', { min_qty: Number(p.min_wholesale_qty) });
    listPrice = Number(p.wholesale_price);
    unit = p.wholesale_unit;
    stockQty = qty * KG_PER_UNIT[unit];
  } else {
    if (WHOLE_UNITS.includes(p.retail_unit) && !Number.isInteger(qty)) fail(400, 'INVALID_QTY');
    listPrice = Number(p.retail_price);
    unit = p.retail_unit;
    stockQty = qty;
  }
  if (Number(p.stock) < stockQty) fail(409, 'OUT_OF_STOCK', { available: Number(p.stock) });

  // Haat rules for the first price
  if (price >= listPrice) fail(400, 'PRICE_NOT_LOWER', { list_price: listPrice }); // just buy at that price
  if (price < listPrice / 2) fail(400, 'PRICE_TOO_LOW', { min_price: money(listPrice / 2) });

  // One bargain at a time per product
  const [open] = await db.query(
    "SELECT id FROM offers WHERE buyer_id = ? AND product_id = ? AND status IN ('open','accepted')",
    [userId, p.id]
  );
  if (open[0]) fail(409, 'OFFER_EXISTS', { offer_id: open[0].id });

  const [ins] = await db.query(
    `INSERT INTO offers (product_id, buyer_id, seller_id, kind, qty, unit, list_price, last_price, turn, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'seller', DATE_ADD(NOW(), INTERVAL ? HOUR))`,
    [p.id, userId, p.seller_id, kind, qty, unit, listPrice, price, HOURS_TO_ANSWER]
  );
  await db.query("INSERT INTO offer_moves (offer_id, side, action, price) VALUES (?, 'buyer', 'offer', ?)", [ins.insertId, price]);
  await notify(ins.insertId, 'offer');

  const [offer] = await findOffers('f.id = ?', [ins.insertId]);
  return offerJson(offer, 'buyer');
}

// ---------- Answer: accept, reject or counter ----------

async function answerOffer(userId, offerId, action, body) {
  await expireOld();
  const conn = await db.getConnection();
  let side;
  try {
    await conn.beginTransaction();

    // Lock the bargain so both sides can't answer at the same moment
    const [rows] = await conn.query(
      'SELECT f.*, s.user_id AS seller_user_id FROM offers f JOIN sellers s ON s.id = f.seller_id WHERE f.id = ? FOR UPDATE OF f',
      [Number(offerId) || 0]
    );
    const f = rows[0];
    if (!f || (f.buyer_id !== userId && f.seller_user_id !== userId)) fail(404, 'OFFER_NOT_FOUND');
    side = f.buyer_id === userId ? 'buyer' : 'seller';
    if (f.status !== 'open') fail(409, 'OFFER_CLOSED', { status: f.status });
    if (f.turn !== side) fail(409, 'NOT_YOUR_TURN');

    const last = Number(f.last_price);
    let update;
    let price = null;

    if (action === 'accept') {
      update = { status: 'accepted', agreed_price: last, turn: null };
      price = last;
    } else if (action === 'reject') {
      update = { status: 'rejected', turn: null };
    } else {
      if (f.moves >= MAX_MOVES) fail(409, 'NO_MORE_COUNTERS');
      price = readPrice(body?.price);
      if (side === 'seller') {
        // Seller comes down, but stays above the buyer's price
        if (price <= last || price > Number(f.list_price)) fail(400, 'INVALID_COUNTER', { min: last, max: Number(f.list_price) });
      } else {
        // Buyer goes up from their own last price, but stays below the seller's
        const [[mine]] = await conn.query(
          "SELECT price FROM offer_moves WHERE offer_id = ? AND side = 'buyer' AND price IS NOT NULL ORDER BY id DESC LIMIT 1",
          [f.id]
        );
        if (price <= Number(mine.price) || price >= last) fail(400, 'INVALID_COUNTER', { min: Number(mine.price), max: last });
      }
      update = { last_price: price, moves: f.moves + 1, turn: side === 'buyer' ? 'seller' : 'buyer' };
    }

    // Every answer gives the other side 24 hours (to answer, or to order)
    await conn.query(`UPDATE offers SET ?, expires_at = DATE_ADD(NOW(), INTERVAL ? HOUR) WHERE id = ?`, [
      update,
      HOURS_TO_ANSWER,
      f.id,
    ]);
    await conn.query('INSERT INTO offer_moves (offer_id, side, action, price) VALUES (?, ?, ?, ?)', [
      f.id,
      side,
      action === 'counter' ? 'counter' : action,
      price,
    ]);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  await notify(Number(offerId), `${side}_${action}`);
  const [offer] = await findOffers('f.id = ?', [Number(offerId)]);
  return offerJson(offer, side);
}

module.exports = { OfferError, findOffers, offerJson, createOffer, answerOffer, expireOld };
