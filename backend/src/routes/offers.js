// FR-27: bargaining (dordam). Rules are in services/offers.js
const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const { OfferError, findOffers, offerJson, createOffer, answerOffer } = require('../services/offers');

const router = express.Router();

// Buyers bargain; sellers answer (and can also buy)
router.use(requireAuth, requireRole('buyer', 'seller'));

// Sends an OfferError as a response, anything else goes to the error handler
async function handle(res, fn) {
  try {
    await fn();
  } catch (err) {
    if (err instanceof OfferError) return res.status(err.status).json(err.body);
    throw err;
  }
}

// Start: { product_id, kind: 'retail' | 'wholesale', qty, price }
router.post('/', (req, res) =>
  handle(res, async () => {
    res.status(201).json({ offer: await createOffer(req.user.id, req.body) });
  })
);

// My bargains: ?as=buyer (default) or ?as=seller (offers to my shop)
router.get('/', async (req, res) => {
  const as = req.query.as === 'seller' ? 'seller' : 'buyer';
  const offers =
    as === 'buyer'
      ? await findOffers('f.buyer_id = ?', [req.user.id])
      : await findOffers('s.user_id = ?', [req.user.id]);
  res.json({ offers: offers.map((f) => offerJson(f, as)) });
});

// One bargain (either side)
router.get('/:id', async (req, res) => {
  const [f] = await findOffers('f.id = ?', [Number(req.params.id) || 0]);
  if (!f || (f.buyer_id !== req.user.id && f.seller_user_id !== req.user.id)) {
    return res.status(404).json({ error: 'OFFER_NOT_FOUND' });
  }
  res.json({ offer: offerJson(f, f.buyer_id === req.user.id ? 'buyer' : 'seller') });
});

// Answers: accept, reject, counter { price }
for (const action of ['accept', 'reject', 'counter']) {
  router.post(`/:id/${action}`, (req, res) =>
    handle(res, async () => {
      res.json({ offer: await answerOffer(req.user.id, req.params.id, action, req.body) });
    })
  );
}

module.exports = router;
