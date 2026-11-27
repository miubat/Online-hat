// FR-19: seller sees new orders, confirms, ships with courier tracking, delivers or cancels.
// Mounted inside routes/seller.js, so the user is already a logged-in seller.
const express = require('express');
const { findOrders, orderJson, changeStatus } = require('../services/orders');

const router = express.Router();

const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

// Only orders of my own shop
const mine = (req) => ({ sql: 's.user_id = ?', value: req.user.id });

// Short required text, e.g. courier name. Returns null if empty or too long.
function text(value, max) {
  const t = typeof value === 'string' ? value.trim() : '';
  return t && t.length <= max ? t : null;
}

// Sends the result of changeStatus
function reply(res, result) {
  if (result.error) {
    const { status, ...body } = result;
    return res.status(status).json(body);
  }
  res.json(result);
}

// My shop's orders, newest first. Optional ?status=pending
router.get('/', async (req, res) => {
  const { status } = req.query;
  if (status !== undefined && !STATUSES.includes(status)) return res.status(400).json({ error: 'INVALID_STATUS' });

  const orders = status
    ? await findOrders('s.user_id = ? AND o.status = ?', [req.user.id, status])
    : await findOrders('s.user_id = ?', [req.user.id]);
  res.json({ orders: orders.map(orderJson) });
});

// One order (includes the buyer's address and phone for delivery)
router.get('/:id', async (req, res) => {
  const [order] = await findOrders('o.id = ? AND s.user_id = ?', [Number(req.params.id) || 0, req.user.id]);
  if (!order) return res.status(404).json({ error: 'ORDER_NOT_FOUND' });
  res.json({ order: orderJson(order) });
});

// pending -> confirmed
router.post('/:id/confirm', async (req, res) => {
  reply(res, await changeStatus(req.params.id, mine(req), 'confirmed'));
});

// confirmed -> shipped, with courier name and tracking number
router.post('/:id/ship', async (req, res) => {
  const courier = text(req.body?.courier, 50);
  if (!courier) return res.status(400).json({ error: 'INVALID_COURIER' });
  const tracking = text(req.body?.tracking_number, 100);
  if (!tracking) return res.status(400).json({ error: 'INVALID_TRACKING' });

  reply(res, await changeStatus(req.params.id, mine(req), 'shipped', { courier, tracking_number: tracking }));
});

// shipped -> delivered. Cash on Delivery: the money is collected now, so it is paid.
router.post('/:id/deliver', async (req, res) => {
  reply(res, await changeStatus(req.params.id, mine(req), 'delivered', { payment_status: 'paid' }));
});

// pending or confirmed -> cancelled. Seller must say why; stock goes back.
router.post('/:id/cancel', async (req, res) => {
  const reason = text(req.body?.reason, 255);
  if (!reason) return res.status(400).json({ error: 'INVALID_REASON' });

  reply(res, await changeStatus(req.params.id, mine(req), 'cancelled', { cancelled_by: 'seller', cancel_reason: reason }));
});

module.exports = router;
