// FR-15: read orders and turn DB rows into clean JSON
// FR-19: move an order to its next status, cancel and put stock back
const db = require('../db');
const { notifyOrder } = require('./notify');

// Fixed fee until the courier API (FR-22): inside Dhaka district vs outside
function deliveryFee(districtNameEn) {
  return districtNameEn === 'Dhaka'
    ? Number(process.env.DELIVERY_FEE_DHAKA || 60)
    : Number(process.env.DELIVERY_FEE_OUTSIDE || 120);
}

// Taka with 2 decimals, without float mess (0.1 + 0.2 problem)
const money = (n) => Math.round(n * 100) / 100;

// DECIMAL comes from MySQL as a string
const num = (v) => (v === null ? null : Number(v));

// Orders matching a WHERE clause (o = orders), newest first, each with items
async function findOrders(where, params) {
  const [rows] = await db.query(
    `SELECT o.*, s.shop_name, s.slug AS shop_slug, d.name_bn AS ship_district_bn, d.name_en AS ship_district_en
     FROM orders o
     JOIN sellers s ON s.id = o.seller_id
     JOIN districts d ON d.id = o.ship_district_id
     WHERE ${where}
     ORDER BY o.id DESC`,
    params
  );
  if (!rows.length) return [];

  const [items] = await db.query(
    // reviewed: FR-21, has the buyer rated this item yet
    `SELECT i.order_id, i.product_id, i.kind, i.title, i.qty, i.unit, i.price, r.id IS NOT NULL AS reviewed
     FROM order_items i LEFT JOIN reviews r ON r.order_id = i.order_id AND r.product_id = i.product_id
     WHERE i.order_id IN (?) ORDER BY i.id`,
    [rows.map((r) => r.id)]
  );
  return rows.map((r) => ({ ...r, items: items.filter((i) => i.order_id === r.id) }));
}

// Clean JSON shape for the app
function orderJson(o) {
  return {
    id: o.id,
    status: o.status,
    type: o.type,
    shop: { name: o.shop_name, slug: o.shop_slug },
    items: o.items.map((i) => ({
      product_id: i.product_id,
      kind: i.kind, // retail or wholesale (FR-28)
      title: i.title,
      qty: num(i.qty),
      unit: i.unit,
      price: num(i.price),
      line_total: money(num(i.price) * num(i.qty)),
      reviewed: Boolean(i.reviewed),
    })),
    subtotal: num(o.subtotal),
    delivery_fee: num(o.delivery_fee),
    total: num(o.total),
    payment_method: o.payment_method,
    payment_status: o.payment_status,
    address: {
      name: o.ship_name,
      phone: o.ship_phone,
      district_id: o.ship_district_id,
      district_bn: o.ship_district_bn,
      district_en: o.ship_district_en,
      upazila: o.ship_upazila,
      details: o.ship_address,
    },
    // FR-19: courier tracking once shipped
    tracking: o.tracking_number ? { courier: o.courier, number: o.tracking_number } : null,
    cancel: o.status === 'cancelled' ? { by: o.cancelled_by, reason: o.cancel_reason } : null,
    created_at: o.created_at,
    confirmed_at: o.confirmed_at,
    shipped_at: o.shipped_at,
    delivered_at: o.delivered_at,
    cancelled_at: o.cancelled_at,
  };
}

// Allowed moves:  pending -> confirmed -> shipped -> delivered
//                 pending or confirmed -> cancelled
const NEXT = {
  confirmed: { from: ['pending'], time: 'confirmed_at' },
  shipped: { from: ['confirmed'], time: 'shipped_at' },
  delivered: { from: ['shipped'], time: 'delivered_at' },
  cancelled: { from: ['pending', 'confirmed'], time: 'cancelled_at' },
};

// Changes an order's status if the move is allowed.
// owner: SQL that limits whose order it is, e.g. { sql: 's.user_id = ?', value: 7 }
// extra: more columns to set, e.g. { courier, tracking_number }
// Returns { order } or { error, status, current_status }.
async function changeStatus(orderId, owner, newStatus, extra = {}, allowedFrom = NEXT[newStatus].from) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Lock the order so two people can't change it at the same time
    const [rows] = await conn.query(
      `SELECT o.id, o.status FROM orders o JOIN sellers s ON s.id = o.seller_id
       WHERE o.id = ? AND ${owner.sql} FOR UPDATE`,
      [Number(orderId) || 0, owner.value]
    );
    const order = rows[0];
    if (!order) {
      await conn.rollback();
      return { status: 404, error: 'ORDER_NOT_FOUND' };
    }
    if (!allowedFrom.includes(order.status)) {
      await conn.rollback();
      return { status: 409, error: 'INVALID_STATUS_CHANGE', current_status: order.status };
    }

    await conn.query(`UPDATE orders SET ?, ${NEXT[newStatus].time} = NOW() WHERE id = ?`, [
      { ...extra, status: newStatus },
      order.id,
    ]);

    // Cancelled: put the items back in stock
    if (newStatus === 'cancelled') {
      const [items] = await conn.query('SELECT product_id, stock_qty FROM order_items WHERE order_id = ?', [order.id]);
      for (const item of items) {
        await conn.query('UPDATE products SET stock = stock + ? WHERE id = ?', [item.stock_qty, item.product_id]);
      }
    }

    await conn.commit();
    await notifyOrder(order.id, newStatus); // FR-20: tell the other side by SMS

    const [updated] = await findOrders('o.id = ?', [order.id]);
    return { order: orderJson(updated) };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { deliveryFee, money, findOrders, orderJson, changeStatus };
