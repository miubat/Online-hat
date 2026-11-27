"use client";
// Quantity + "Add to cart". The cart is saved on the phone (see lib/store.js).
import { useState } from "react";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { cart } from "@/lib/store";
import { formatNumber } from "@/lib/format";

// kg and litre can be 0.5 steps; piece and dozen are whole numbers
const stepFor = (unit) => (unit === "kg" || unit === "litre" ? 0.5 : 1);

export default function AddToCart({ item }) {
  const t = useTranslations();
  const locale = useLocale();
  const step = stepFor(item.unit);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const change = (delta) => setQty((q) => Math.min(item.stock, Math.max(step, q + delta)));

  function add() {
    const items = cart.get();
    const existing = items.find((i) => i.product_id === item.product_id);
    const next = existing
      ? items.map((i) => (i === existing ? { ...i, ...item, qty: Math.min(item.stock, i.qty + qty) } : i))
      : [...items, { ...item, qty }];
    cart.set(next);
    setAdded(true);
  }

  return (
    <div className="space-y-2 rounded-xl bg-white p-4 shadow-sm">
      <p className="text-sm text-stone-500">{t("product.quantity")}</p>
      <div className="flex items-center gap-3">
        <button onClick={() => change(-step)} className="h-12 w-12 rounded-full bg-stone-100 text-2xl" aria-label="-">
          −
        </button>
        <span className="min-w-20 text-center text-xl font-bold">
          {formatNumber(qty, locale)} {t(`units.${item.unit}`)}
        </span>
        <button onClick={() => change(step)} className="h-12 w-12 rounded-full bg-stone-100 text-2xl" aria-label="+">
          +
        </button>
      </div>
      {added ? (
        <Link href="/cart" className="block rounded-xl bg-brand-light py-3 text-center text-lg font-semibold text-brand-dark">
          {t("product.added")} → {t("nav.cart")}
        </Link>
      ) : (
        <button onClick={add} className="w-full rounded-xl bg-brand py-3 text-lg font-semibold text-white active:bg-brand-dark">
          {t("product.addToCart")}
        </button>
      )}
    </div>
  );
}
