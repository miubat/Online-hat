"use client";
// The buy area of a product page, like a stall at the haat:
//   retail or wholesale -> how much -> add to cart, or bargain (FR-27, FR-28)
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { api } from "@/lib/api";
import { session, useSaved } from "@/lib/store";
import { addToCart, maxQtyFor, stepFor, money } from "@/lib/cart";
import { firstOfferPrices } from "@/lib/dordam";
import { formatNumber, formatPrice } from "@/lib/format";
import { useErrorText } from "@/lib/errors";
import PriceButtons from "./PriceButtons";

export default function BuyBox({ product }) {
  const t = useTranslations();
  const locale = useLocale();
  const path = usePathname();
  const current = useSaved(session);
  const errorText = useErrorText();

  const hasWholesale = Boolean(product.wholesale);
  const [kind, setKind] = useState("retail");
  const deal = kind === "wholesale" ? product.wholesale : product.retail; // price + unit for this kind
  const minQty = kind === "wholesale" ? product.wholesale.min_qty : stepFor(product.retail.unit);
  const maxQty = maxQtyFor(product, kind);
  const step = stepFor(deal.unit);

  // Start at 1 (retail) or the wholesale minimum
  const startQty = (k) => (k === "wholesale" ? product.wholesale.min_qty : Math.max(stepFor(product.retail.unit), Math.min(1, product.stock)));
  const [qty, setQty] = useState(startQty("retail"));
  const [added, setAdded] = useState(false);
  const [bargaining, setBargaining] = useState(false);
  const [offerPrice, setOfferPrice] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const unit = (u) => t(`units.${u}`);
  const canBuy = maxQty >= minQty;

  function chooseKind(next) {
    setKind(next);
    setQty(startQty(next));
    setAdded(false);
    setBargaining(false);
    setOfferPrice("");
    setError("");
  }

  const change = (delta) => setQty((q) => Math.min(maxQty, Math.max(minQty, money(q + delta))));

  function add() {
    addToCart({
      product_id: product.id,
      kind,
      qty,
      title: product.title,
      price: deal.price,
      unit: deal.unit,
      minQty,
      maxQty,
      image: product.images[0]?.url || null,
      shop: { name: product.shop.name, slug: product.shop.slug },
    });
    setAdded(true);
  }

  async function sendOffer() {
    setBusy(true);
    setError("");
    try {
      await api("/api/offers", {
        method: "POST",
        token: current.token,
        body: { product_id: product.id, kind, qty, price: Number(offerPrice) },
      });
      setSent(true);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  if (!canBuy) return null;

  return (
    <section className="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
      {/* Retail or wholesale: two big buttons */}
      {hasWholesale && (
        <div className="grid grid-cols-2 gap-2">
          {[
            { k: "retail", icon: "🛒", label: t("buy.retail"), d: product.retail },
            { k: "wholesale", icon: "🚚", label: t("buy.wholesale"), d: product.wholesale },
          ].map((o) => (
            <button
              key={o.k}
              onClick={() => chooseKind(o.k)}
              className={`rounded-xl border-2 p-3 text-left ${kind === o.k ? "border-brand bg-brand-light" : "border-stone-200"}`}
            >
              <span className="block text-lg font-bold">
                {o.icon} {o.label}
              </span>
              <span className="text-stone-600">
                {formatPrice(o.d.price, locale)}/{unit(o.d.unit)}
              </span>
            </button>
          ))}
        </div>
      )}
      {kind === "wholesale" && (
        <p className="text-sm text-gur">{t("buy.minQty", { qty: formatNumber(minQty, locale), unit: unit(deal.unit) })}</p>
      )}

      {/* How much */}
      <div>
        <p className="text-stone-500">{t("buy.howMuch")}</p>
        <div className="flex items-center gap-3 pt-1">
          <button onClick={() => change(-step)} className="h-14 w-14 rounded-full bg-stone-100 text-3xl" aria-label="-">
            −
          </button>
          <span className="min-w-24 text-center text-2xl font-bold">
            {formatNumber(qty, locale)} {unit(deal.unit)}
          </span>
          <button onClick={() => change(step)} className="h-14 w-14 rounded-full bg-stone-100 text-3xl" aria-label="+">
            +
          </button>
        </div>
        <p className="pt-2 text-lg">
          {formatPrice(deal.price, locale)} × {formatNumber(qty, locale)} = <b className="text-brand">{formatPrice(money(deal.price * qty), locale)}</b>
        </p>
      </div>

      {/* Buy at the price */}
      {added ? (
        <Link href="/cart" className="block rounded-xl bg-brand-light py-3.5 text-center text-lg font-semibold text-brand-dark">
          {t("product.added")} → {t("nav.cart")}
        </Link>
      ) : (
        <button onClick={add} className="w-full rounded-xl bg-brand py-3.5 text-lg font-semibold text-white active:bg-brand-dark">
          🛒 {t("product.addToCart")}
        </button>
      )}

      {/* Bargain like at the haat */}
      {!product.negotiable ? (
        <p className="text-center text-sm text-stone-500">🔒 {t("buy.fixedPrice")}</p>
      ) : sent ? (
        <div className="space-y-2 rounded-xl bg-gur-light p-3 text-gur">
          <p className="font-semibold">✓ {t("buy.sent")}</p>
          <Link href="/dordam" className="font-semibold underline">
            {t("buy.seeDordam")} →
          </Link>
        </div>
      ) : !bargaining ? (
        <button onClick={() => setBargaining(true)} className="w-full rounded-xl border-2 border-gur bg-white py-3.5 text-lg font-semibold text-gur">
          🤝 {t("buy.dordam")}
        </button>
      ) : !current ? (
        <Link href={`/login?next=${encodeURIComponent(path)}`} className="block rounded-xl bg-gur-light py-3 text-center font-semibold text-gur">
          {t("buy.loginToDordam")}
        </Link>
      ) : (
        <div className="space-y-3 rounded-xl bg-gur-light/60 p-3">
          <p className="font-semibold">{t("buy.yourPrice", { unit: unit(deal.unit) })}</p>
          <p className="text-sm text-stone-500">{t("buy.sellerPrice", { price: formatNumber(deal.price, locale) })}</p>
          <PriceButtons prices={firstOfferPrices(deal.price)} value={offerPrice} onChange={setOfferPrice} />
          <button
            disabled={busy || !offerPrice}
            onClick={sendOffer}
            className="w-full rounded-xl bg-gur py-3.5 text-lg font-semibold text-white disabled:opacity-50"
          >
            🤝 {t("buy.send")}
          </button>
        </div>
      )}

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">{error}</p>}
    </section>
  );
}
