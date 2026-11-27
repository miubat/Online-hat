"use client";
// My bargains (FR-27), shown like a talk at the haat:
//   "You: ৳170"  "Seller: ৳190"  -> big buttons: Agree / No / My price
// Sellers also see a tab with offers to their shop.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { session, useSaved } from "@/lib/store";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import { addToCart, money } from "@/lib/cart";
import { sellerCounterPrices, buyerCounterPrices } from "@/lib/dordam";
import { formatNumber } from "@/lib/format";
import NeedLogin from "@/components/NeedLogin";
import PriceButtons from "@/components/PriceButtons";

export default function DordamPage() {
  const t = useTranslations("dordam");
  const current = useSaved(session);

  if (current === undefined) return null; // not loaded yet
  if (!current) return <NeedLogin message={t("needLogin")} />;
  return <Bargains isSeller={current.user.role === "seller"} />;
}

function Bargains({ isSeller }) {
  const t = useTranslations("dordam");
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [side, setSide] = useState(isSeller ? "seller" : "buyer");
  const [offers, setOffers] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    authApi(`/api/offers?as=${side}`)
      .then((d) => setOffers(d.offers))
      .catch((err) => setError(errorText(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload when the tab changes
  }, [side]);

  const replace = (offer) => setOffers((list) => list.map((o) => (o.id === offer.id ? offer : o)));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">🤝 {t("title")}</h1>

      {isSeller && (
        <div className="grid grid-cols-2 gap-2">
          {["seller", "buyer"].map((s) => (
            <button
              key={s}
              onClick={() => {
                setOffers(null);
                setSide(s);
              }}
              className={`rounded-xl py-3 text-lg font-semibold ${side === s ? "bg-gur text-white" : "bg-white shadow-sm"}`}
            >
              {s === "seller" ? `🏪 ${t("asSeller")}` : `🛒 ${t("asBuyer")}`}
            </button>
          ))}
        </div>
      )}

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">{error}</p>}
      {offers?.length === 0 && (
        <div className="space-y-2 pt-6 text-center text-stone-500">
          <p className="text-5xl">🤝</p>
          <p className="text-lg">{t("empty")}</p>
          {side === "buyer" && <p>{t("emptyHint")}</p>}
        </div>
      )}
      {offers?.map((o) => (
        <OfferCard key={o.id} offer={o} onChange={replace} />
      ))}
    </div>
  );
}

function OfferCard({ offer, onChange }) {
  const t = useTranslations();
  const td = useTranslations("dordam");
  const locale = useLocale();
  const router = useRouter();
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [countering, setCountering] = useState(false);
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const me = offer.side; // "buyer" or "seller"
  const unit = t(`units.${offer.unit}`);
  const who = (side) => (side === me ? td("you") : side === "buyer" ? offer.buyer_name || td("buyer") : offer.shop.name);
  const [openedAt] = useState(() => Date.now()); // time when this card was first shown
  const hoursLeft = Math.max(0, Math.ceil((new Date(offer.expires_at) - openedAt) / 3_600_000));

  // Ready-made prices for my counter
  const myLastPrice = [...offer.moves].reverse().find((m) => m.side === me && m.price !== null)?.price;
  const counterPrices =
    me === "seller" ? sellerCounterPrices(offer.last_price, offer.list_price) : buyerCounterPrices(myLastPrice, offer.last_price);

  async function act(action, body = {}) {
    setBusy(true);
    setError("");
    try {
      const d = await authApi(`/api/offers/${offer.id}/${action}`, { method: "POST", body });
      onChange(d.offer);
      setCountering(false);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  // Agreed: put the deal in the cart at the agreed price and go there
  function buyNow() {
    addToCart({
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
    router.push("/cart");
  }

  const statusColor = {
    open: "bg-amber-100 text-amber-800",
    accepted: "bg-brand-light text-brand-dark",
    ordered: "bg-brand-light text-brand-dark",
    rejected: "bg-stone-200 text-stone-600",
    expired: "bg-stone-200 text-stone-600",
  }[offer.status];

  return (
    <article className={`space-y-3 rounded-2xl bg-white p-4 shadow-sm ${offer.my_turn ? "ring-2 ring-gur" : ""}`}>
      <div className="flex gap-3">
        {offer.product.image && (
          // eslint-disable-next-line @next/next/no-img-element -- our API photo
          <img src={offer.product.image} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
        )}
        <div className="min-w-0 flex-1">
          <Link href={`/products/${offer.product.id}`} className="font-bold">
            {offer.product.title}
          </Link>
          <p className="text-stone-500">
            {formatNumber(offer.qty, locale)} {unit} · {offer.kind === "wholesale" ? t("buy.wholesale") : t("buy.retail")} ·{" "}
            {me === "buyer" ? offer.shop.name : offer.buyer_name || td("buyer")}
          </p>
          <span className={`mt-1 inline-block rounded-full px-3 py-0.5 text-sm font-semibold ${statusColor}`}>{td(`status.${offer.status}`)}</span>
        </div>
      </div>

      {/* The talk, like at the haat */}
      <div className="space-y-1.5 rounded-xl bg-stone-50 p-3">
        <p className="text-sm text-stone-400">{t("buy.sellerPrice", { price: formatNumber(offer.list_price, locale) })}/{unit}</p>
        {offer.moves.map((m, i) => (
          <p key={i} className={`flex ${m.side === me ? "justify-end" : "justify-start"}`}>
            <span className={`rounded-2xl px-3 py-1.5 text-lg ${m.side === me ? "bg-brand-light text-brand-dark" : "bg-white shadow-sm"}`}>
              {m.action === "accept"
                ? td("agreed", { who: who(m.side) })
                : m.action === "reject"
                  ? td("refused", { who: who(m.side) })
                  : td("said", { who: who(m.side), price: formatNumber(m.price, locale) })}
            </span>
          </p>
        ))}
      </div>

      {offer.status === "open" && (
        <p className={`text-sm ${offer.my_turn ? "font-semibold text-gur" : "text-stone-500"}`}>
          {offer.my_turn ? `👉 ${td("yourTurn")}` : `⏳ ${td("waiting")}`} · {td("hoursLeft", { hours: formatNumber(hoursLeft, locale) })}
        </p>
      )}

      {/* My answer: big, simple buttons */}
      {offer.my_turn && !countering && (
        <div className="grid grid-cols-3 gap-2">
          <button disabled={busy} onClick={() => act("accept")} className="col-span-3 rounded-xl bg-brand py-3.5 text-lg font-bold text-white disabled:opacity-60">
            ✓ {td("accept", { price: formatNumber(offer.last_price, locale) })}
          </button>
          {offer.can_counter && (
            <button onClick={() => setCountering(true)} className="col-span-2 rounded-xl border-2 border-gur py-3 text-lg font-semibold text-gur">
              💬 {td("myPrice")}
            </button>
          )}
          <button
            disabled={busy}
            onClick={() => act("reject")}
            className={`${offer.can_counter ? "" : "col-span-3"} rounded-xl border border-red-200 py-3 text-lg text-red-700 disabled:opacity-60`}
          >
            ✗ {td("reject")}
          </button>
        </div>
      )}

      {countering && (
        <div className="space-y-3 rounded-xl bg-gur-light/60 p-3">
          <PriceButtons prices={counterPrices} value={price} onChange={setPrice} />
          {me === "buyer" && <p className="text-sm text-gur">{td("lastMove")}</p>}
          <div className="flex gap-2">
            <button
              disabled={busy || !price}
              onClick={() => act("counter", { price: Number(price) })}
              className="flex-1 rounded-xl bg-gur py-3 text-lg font-semibold text-white disabled:opacity-50"
            >
              {td("sendPrice")}
            </button>
            <button onClick={() => setCountering(false)} className="rounded-xl bg-stone-100 px-4">
              ✕
            </button>
          </div>
        </div>
      )}

      {offer.status === "accepted" && me === "buyer" && (
        <div className="space-y-1">
          <p className="text-center text-stone-600">
            {td("toPay", {
              qty: formatNumber(offer.qty, locale),
              unit,
              price: formatNumber(offer.agreed_price, locale),
              total: formatNumber(money(offer.qty * offer.agreed_price), locale),
            })}
          </p>
          <button onClick={buyNow} className="w-full rounded-xl bg-brand py-3.5 text-lg font-bold text-white">
            🛒 {td("buyNow", { price: formatNumber(offer.agreed_price, locale), unit })}
          </button>
          <p className="text-center text-sm text-stone-500">{td("hoursLeft", { hours: formatNumber(hoursLeft, locale) })}</p>
        </div>
      )}
      {offer.status === "ordered" && offer.order_id && me === "buyer" && (
        <Link href={`/orders/${offer.order_id}`} className="block text-center text-brand">
          {t("orders.order", { id: offer.order_id })} →
        </Link>
      )}

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">{error}</p>}
    </article>
  );
}
