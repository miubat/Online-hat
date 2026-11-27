"use client";
// Cart helpers. The cart itself is saved on the phone (lib/store.js).
import { cart } from "./store";

// kg and litre can go in 0.5 steps; piece and dozen are whole numbers
export const stepFor = (unit) => (unit === "kg" || unit === "litre" ? 0.5 : 1);

// Taka with 2 decimals without float mess
export const money = (n) => Math.round(n * 100) / 100;

export function setQty(productId, qty) {
  cart.set(cart.get().map((i) => (i.product_id === productId ? { ...i, qty } : i)));
}

export function removeItem(productId) {
  cart.set(cart.get().filter((i) => i.product_id !== productId));
}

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
