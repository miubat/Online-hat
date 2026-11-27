// FR-17: wanted board (RFQ). Rules are in services/rfq.js
//   Anyone can see open requests; buyers post; sellers send offers; the buyer picks one.
const express = require('express');
const { requireAuth, optionalAuth, requireRole } = require('../middleware/auth');
const rfq = require('../services/rfq');

const router = express.Router();
const member = [requireAuth, requireRole('buyer', 'seller')];

async function handle(res, fn) {
  try {
    await fn();
  } catch (err) {
    if (err instanceof rfq.RfqError) return res.status(err.status).json(err.body);
    throw err;
  }
}

// The board: open requests, newest first. ?category_id= (includes sub-categories) &district_id=
// ?mine=true: all my own requests (any status)
router.get('/', optionalAuth, async (req, res) => {
  const where = [];
  const params = [];
  if (req.query.mine === 'true') {
    if (!req.user) return res.status(401).json({ error: 'UNAUTHORIZED' });
    where.push('r.buyer_id = ?');
    params.push(req.user.id);
  } else {
    where.push("r.status = 'open'");
  }
  const categoryId = Number(req.query.category_id);
  if (categoryId) {
    where.push('(c.id = ? OR c.parent_id = ?)');
    params.push(categoryId, categoryId);
  }
  const districtId = Number(req.query.district_id);
  if (districtId) {
    where.push('r.preferred_district_id = ?');
    params.push(districtId);
  }

  const rows = await rfq.findRequests(where.join(' AND '), params);
  res.json({ requests: rows.map((r) => rfq.requestJson(r, req.user?.id)) });
});

// One request. The owner also sees all offers; a seller sees their own offer.
router.get('/:id', optionalAuth, async (req, res) => {
  const [r] = await rfq.findRequests('r.id = ?', [Number(req.params.id) || 0]);
  if (!r) return res.status(404).json({ error: 'REQUEST_NOT_FOUND' });

  const request = rfq.requestJson(r, req.user?.id);
  const body = { request };
  if (request.is_mine) body.bids = await rfq.findBids(r.id);
  else if (req.user?.role === 'seller') body.my_bid = (await rfq.findBids(r.id, { sellerUserId: req.user.id }))[0] || null;
  res.json(body);
});

// Post a request: { title, category_id, qty, unit, district_id?, needed_by?, max_price?, note? }
router.post('/', member, (req, res) =>
  handle(res, async () => {
    res.status(201).json({ request: await rfq.createRequest(req.user.id, req.body) });
  })
);

// Owner closes it without choosing
router.post('/:id/close', member, (req, res) =>
  handle(res, async () => {
    await rfq.closeRequest(req.user.id, req.params.id);
    res.json({ closed: true });
  })
);

// Owner picks an offer: { bid_id } -> an agreed bargain to order (24 hours)
router.post('/:id/choose', member, (req, res) =>
  handle(res, async () => {
    const offerId = await rfq.chooseBid(req.user.id, req.params.id, req.body?.bid_id);
    res.json({ offer_id: offerId });
  })
);

// Seller sends or changes their offer: { product_id, price, note? }
router.put('/:id/bid', requireAuth, requireRole('seller'), (req, res) =>
  handle(res, async () => {
    res.json({ bid: await rfq.placeBid(req.user.id, req.params.id, req.body) });
  })
);

// Seller takes their offer back
router.delete('/:id/bid', requireAuth, requireRole('seller'), (req, res) =>
  handle(res, async () => {
    await rfq.withdrawBid(req.user.id, req.params.id);
    res.json({ withdrawn: true });
  })
);

module.exports = router;
