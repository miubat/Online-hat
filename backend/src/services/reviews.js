// FR-21: save reviews, keep shop/product ratings up to date, list reviews
const db = require('../db');

// Rating as JSON: { avg: 4.5, count: 2 }, avg is null when there are no reviews
const ratingJson = (avg, count) => ({ avg: avg === null ? null : Number(avg), count });

// Saves one review for an item of a delivered order.
// Returns { review } or { status, error }.
async function addReview(buyerId, orderId, productId, rating, comment) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [orders] = await conn.query('SELECT id, seller_id, status FROM orders WHERE id = ? AND buyer_id = ?', [
      orderId,
      buyerId,
    ]);
    const order = orders[0];
    if (!order) return { status: 404, error: 'ORDER_NOT_FOUND' };
    if (order.status !== 'delivered') return { status: 409, error: 'ORDER_NOT_DELIVERED' };

    const [items] = await conn.query('SELECT id FROM order_items WHERE order_id = ? AND product_id = ?', [
      order.id,
      productId,
    ]);
    if (!items[0]) return { status: 400, error: 'PRODUCT_NOT_IN_ORDER' };

    let reviewId;
    try {
      const [ins] = await conn.query('INSERT INTO reviews SET ?', [{
        order_id: order.id,
        buyer_id: buyerId,
        seller_id: order.seller_id,
        product_id: productId,
        rating,
        comment,
      }]);
      reviewId = ins.insertId;
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') return { status: 409, error: 'ALREADY_REVIEWED' };
      throw err;
    }

    // Recount from all reviews, so the average can never drift
    await conn.query(
      `UPDATE products SET
         rating_avg = (SELECT ROUND(AVG(rating), 2) FROM reviews WHERE product_id = ?),
         rating_count = (SELECT COUNT(*) FROM reviews WHERE product_id = ?)
       WHERE id = ?`,
      [productId, productId, productId]
    );
    await conn.query(
      `UPDATE sellers SET
         rating_avg = (SELECT ROUND(AVG(rating), 2) FROM reviews WHERE seller_id = ?),
         rating_count = (SELECT COUNT(*) FROM reviews WHERE seller_id = ?)
       WHERE id = ?`,
      [order.seller_id, order.seller_id, order.seller_id]
    );

    await conn.commit();
    const [review] = await findReviews('r.id = ?', [reviewId]);
    return { review };
  } finally {
    await conn.rollback().catch(() => {}); // no-op after commit; undoes on early return or error
    conn.release();
  }
}

// Reviews matching a WHERE clause (r = reviews), newest first, at most 50
async function findReviews(where, params) {
  const [rows] = await db.query(
    `SELECT r.id, r.rating, r.comment, r.created_at, r.product_id, p.title AS product_title, u.name
     FROM reviews r
     JOIN products p ON p.id = r.product_id
     JOIN users u ON u.id = r.buyer_id
     WHERE ${where}
     ORDER BY r.id DESC
     LIMIT 50`,
    params
  );
  return rows.map((r) => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    product: { id: r.product_id, title: r.product_title },
    // Only the first name, never the phone
    reviewer_name: r.name ? r.name.split(/\s+/)[0] : null,
    created_at: r.created_at,
  }));
}

module.exports = { ratingJson, addReview, findReviews };
