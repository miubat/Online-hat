// FR-15: read orders and turn DB rows into clean JSON
const db = require('../db');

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
    'SELECT order_id, product_id, title, qty, unit, price FROM order_items WHERE order_id IN (?) ORDER BY id',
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
      title: i.title,
      qty: num(i.qty),
      unit: i.unit,
      price: num(i.price),
      line_total: money(num(i.price) * num(i.qty)),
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
    created_at: o.created_at,
  };
}

module.exports = { deliveryFee, money, findOrders, orderJson };
