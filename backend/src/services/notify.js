// FR-20: SMS to seller and buyer when an order is placed or its status changes.
// SMS problems never break the order: errors are only logged.
const db = require('../db');
const { sendSms } = require('./sms');

// Short Bangla messages (Bangla SMS fits 70 letters per part, so keep them short).
// Each returns [{ to: 'buyer' | 'seller', text }]
const MESSAGES = {
  placed: (o) => [
    { to: 'seller', text: `Kheto: নতুন অর্ডার #${o.id}। ${o.item_count}টি পণ্য, মোট ৳${o.total}। অ্যাপে confirm করুন।` },
    { to: 'buyer', text: `Kheto: অর্ডার #${o.id} নেওয়া হয়েছে (${o.shop_name})। মোট ৳${o.total}, ক্যাশ অন ডেলিভারি।` },
  ],
  confirmed: (o) => [{ to: 'buyer', text: `Kheto: অর্ডার #${o.id} confirm করেছে ${o.shop_name}।` }],
  shipped: (o) => [
    { to: 'buyer', text: `Kheto: অর্ডার #${o.id} পাঠানো হয়েছে। ${o.courier} ট্র্যাকিং: ${o.tracking_number}` },
  ],
  delivered: (o) => [{ to: 'buyer', text: `Kheto: অর্ডার #${o.id} পৌঁছেছে। ধন্যবাদ! অ্যাপে রিভিউ দিন।` }],
  // Tell the other side: seller cancelled -> buyer, buyer cancelled -> seller
  cancelled: (o) =>
    o.cancelled_by === 'seller'
      ? [{ to: 'buyer', text: `Kheto: অর্ডার #${o.id} বাতিল করেছে ${o.shop_name}। কারণ: ${o.cancel_reason}` }]
      : [{ to: 'seller', text: `Kheto: ক্রেতা অর্ডার #${o.id} বাতিল করেছেন।` }],
};

// event: placed | confirmed | shipped | delivered | cancelled
async function notifyOrder(orderId, event) {
  try {
    const [rows] = await db.query(
      `SELECT o.id, o.total, o.courier, o.tracking_number, o.cancelled_by, o.cancel_reason, s.shop_name,
              bu.phone AS buyer_phone, su.phone AS seller_phone,
              (SELECT COUNT(*) FROM order_items i WHERE i.order_id = o.id) AS item_count
       FROM orders o
       JOIN sellers s ON s.id = o.seller_id
       JOIN users bu ON bu.id = o.buyer_id
       JOIN users su ON su.id = s.user_id
       WHERE o.id = ?`,
      [orderId]
    );
    const order = rows[0];
    if (!order || !MESSAGES[event]) return;

    order.total = Number(order.total); // "1360.00" -> 1360
    for (const { to, text } of MESSAGES[event](order)) {
      await sendSms(to === 'buyer' ? order.buyer_phone : order.seller_phone, text);
    }
  } catch (err) {
    console.error(`SMS for order ${orderId} (${event}) failed:`, err.message);
  }
}

module.exports = { notifyOrder };
