"use client";
// Cart helpers. The cart itself is saved on the phone (lib/store.js).
// A cart item is one of:
//   retail:    { product_id, kind: "retail", qty, price, unit, maxQty, ... }
//   wholesale: { product_id, kind: "wholesale", qty, price, unit: "mon", minQty, maxQty, ... }
//   bargain:   { offer_id, product_id, kind, qty, price, unit, ... }  (agreed price, qty is fixed)
import { cart } from "./store";

// kg and litre can go in 0.5 steps; piece, dozen and mon are whole numbers
export const stepFor = (unit) => (unit === "kg" || unit === "litre" ? 0.5 : 1);

// How many kg one wholesale unit is (same as the backend)
export const KG_PER_UNIT = { mon: 40, kg: 1 };

// Taka with 2 decimals without float mess
export const money = (n) => Math.round(n * 100) / 100;

// One line per product + kind; a bargain is its own line
export const itemKey = (i) => (i.offer_id ? `offer:${i.offer_id}` : `${i.product_id}:${i.kind || "retail"}`);

// Most you can take: stock is counted in the retail unit (kg for wholesale products)
export function maxQtyFor(product, kind) {
  if (kind === "wholesale") return Math.floor(product.stock / KG_PER_UNIT[product.wholesale.unit]);
  return product.stock;
}

// Adds to the cart (or adds more to the same line)
export function addToCart(item) {
  const items = cart.get();
  const key = itemKey(item);
  const existing = items.find((i) => itemKey(i) === key);
  if (item.offer_id && existing) return; // a bargain is added once
  cart.set(
    existing
      ? items.map((i) => (i === existing ? { ...i, ...item, qty: Math.min(item.maxQty, money(i.qty + item.qty)) } : i))
      : [...items, item]
  );
}

export function setQty(key, qty) {
  cart.set(cart.get().map((i) => (itemKey(i) === key ? { ...i, qty } : i)));
}

export function removeItem(key) {
  cart.set(cart.get().filter((i) => itemKey(i) !== key));
}

// An agreed bargain (FR-27, or a chosen wanted-board offer FR-17) as a cart line
export const offerToCartItem = (offer) => ({
  offer_id: offer.id,
  product_id: offer.product.id,
  kind: offer.kind,
  qty: offer.qty,
  minQty: offer.qty,
  maxQty: offer.qty,
  price: offer.agreed_price,
  unit: offer.unit,
  title: offer.product.title,
  image: offer.product.image,
  shop: offer.shop,
});

// What the server needs at checkout
export const toOrderItem = (i) =>
  i.offer_id ? { offer_id: i.offer_id } : { product_id: i.product_id, qty: i.qty, kind: i.kind || "retail" };

// One order per shop, so show the cart grouped by shop: [{ shop, items, subtotal }]
export function groupByShop(items) {
  const groups = [];
  for (const item of items) {
    let group = groups.find((g) => g.shop.slug === item.shop.slug);
    if (!group) {
      group = { shop: item.shop, items: [], subtotal: 0 };
      groups.push(group);
    }
    group.items.push(item);
    group.subtotal = money(group.subtotal + item.price * item.qty);
  }
  return groups;
}
