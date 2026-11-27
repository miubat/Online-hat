"use client";
// One need on the wanted board (FR-17)
//   Owner: sees offers (cheapest first), takes one -> buys at that price; or closes the need
//   Seller: sends, changes or takes back their own offer
//   Others: just see it
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { api } from "@/lib/api";
import { session, useSaved } from "@/lib/store";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import { addToCart, offerToCartItem } from "@/lib/cart";
import { rfqOfferPrices } from "@/lib/dordam";
import { formatNumber, formatDate, localName } from "@/lib/format";
import Rating from "@/components/Rating";
import PriceButtons from "@/components/PriceButtons";
import { field, BackLink, ErrorText } from "@/components/seller/ui";

export default function RequestPage() {
  const { id } = useParams();
  const current = useSaved(session);
  const errorText = useErrorText();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = () =>
    api(`/api/requests/${id}`, { token: current?.token })
      .then(setData)
      .catch((err) => setError(errorText(err)));

  useEffect(() => {
    if (current === undefined) return; // wait until we know who is looking
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload when the id or login changes
  }, [id, current]);

  if (error) return <ErrorText>{error}</ErrorText>;
  if (!data) return null;

  const r = data.request;
  return (
    <div className="space-y-4">
      <RequestDetails request={r} />
      {r.is_mine ? (
        <OwnerView request={r} bids={data.bids} onChange={load} />
      ) : current?.user.role === "seller" ? (
        <SellerOffer request={r} myBid={data.my_bid} onChange={load} />
      ) : (
        r.status === "open" && <GuestNote />
      )}
    </div>
  );
}

function RequestDetails({ request: r }) {
  const t = useTranslations();
  const locale = useLocale();
  const unit = t(`units.${r.unit}`);
  return (
    <>
      <BackLink href="/requests">{t("rfq.title")}</BackLink>
      <section className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
        <h1 className="text-2xl leading-snug font-bold">📢 {t("rfq.need", { qty: formatNumber(r.qty, locale), unit, title: r.title })}</h1>
        <p className="text-stone-500">
          {localName(r.category, locale)} · {r.is_mine ? t("rfq.mine") : t("rfq.from", { name: r.buyer_name || "—" })} ·{" "}
          {t(`rfq.status.${r.status}`)}
        </p>
        <p className="flex flex-wrap gap-x-3 text-lg">
          {r.district && <span>📍 {localName(r.district, locale)}</span>}
          {r.needed_by && <span>⏰ {t("rfq.by", { date: formatDate(r.needed_by, locale) })}</span>}
          {r.max_price && <span>💰 {t("rfq.maxPrice", { price: formatNumber(r.max_price, locale), unit })}</span>}
        </p>
        {r.note && <p className="rounded-xl bg-stone-50 p-3 text-stone-700">{r.note}</p>}
      </section>
    </>
  );
}

// ---------- The buyer who posted it ----------

function OwnerView({ request: r, bids, onChange }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const unit = t(`units.${r.unit}`);

  async function run(fn) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const choose = (bid) =>
    window.confirm(t("rfq.chooseConfirm", { shop: bid.shop.name, price: formatNumber(bid.price, locale) })) &&
    run(async () => {
      await authApi(`/api/requests/${r.id}/choose`, { method: "POST", body: { bid_id: bid.id } });
      await onChange();
    });

  // The chosen offer is an agreed bargain: put it in the cart at that price
  const buyNow = (bid) =>
    run(async () => {
      const { offer } = await authApi(`/api/offers/${bid.offer_id}`);
      if (offer.status === "accepted") {
        addToCart(offerToCartItem(offer));
        router.push("/cart");
      } else {
        router.push("/dordam");
      }
    });

  const close = () =>
    window.confirm(t("rfq.closeConfirm")) &&
    run(async () => {
      await authApi(`/api/requests/${r.id}/close`, { method: "POST", body: {} });
      await onChange();
    });

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold">{t("rfq.offersTitle")}</h2>
      {bids.length === 0 && <p className="rounded-xl bg-white p-4 text-stone-500 shadow-sm">{t("rfq.noOffers")}</p>}
      {bids.map((b) => (
        <article
          key={b.id}
          className={`space-y-2 rounded-2xl bg-white p-4 shadow-sm ${b.status === "chosen" ? "ring-2 ring-brand" : b.status === "not_chosen" ? "opacity-50" : ""}`}
        >
          <div className="flex gap-3">
            {b.product.image && (
              // eslint-disable-next-line @next/next/no-img-element -- our API photo
              <img src={b.product.image} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
            )}
            <div className="min-w-0 flex-1">
              <Link href={`/${b.shop.slug}`} className="font-bold">
                🏪 {b.shop.name} {b.shop.verified && <span className="text-brand">✓</span>}
              </Link>
              <p className="text-sm text-stone-500">
                📍 {locale === "en" ? b.shop.district_en : b.shop.district_bn} ·{" "}
                <Link href={`/products/${b.product.id}`} className="text-brand">
                  {b.product.title}
                </Link>
              </p>
              <Rating rating={b.shop.rating} small />
            </div>
          </div>
          <p className="flex items-baseline justify-between">
            <span className="text-2xl font-bold text-brand">{t("rfq.perUnit", { price: formatNumber(b.price, locale), unit })}</span>
            <span className="text-stone-600">{t("rfq.total", { total: formatNumber(b.total, locale) })}</span>
          </p>
          {b.note && <p className="rounded-lg bg-stone-50 p-2 text-stone-700">💬 {b.note}</p>}

          {r.status === "open" && b.status === "active" && (
            <button disabled={busy} onClick={() => choose(b)} className="w-full rounded-xl bg-brand py-3 text-lg font-bold text-white disabled:opacity-60">
              ✓ {t("rfq.choose")}
            </button>
          )}
          {b.status === "chosen" && (
            <>
              <p className="font-semibold text-brand">{t("rfq.chosen")}</p>
              <button disabled={busy} onClick={() => buyNow(b)} className="w-full rounded-xl bg-brand py-3 text-lg font-bold text-white disabled:opacity-60">
                🛒 {t("rfq.buyNow")}
              </button>
            </>
          )}
        </article>
      ))}

      <ErrorText>{error}</ErrorText>
      {r.status === "open" && (
        <button disabled={busy} onClick={close} className="w-full rounded-xl border border-red-200 bg-white py-3 text-red-700">
          {t("rfq.close")}
        </button>
      )}
    </section>
  );
}

// ---------- A seller sending an offer ----------

function SellerOffer({ request: r, myBid, onChange }) {
  const t = useTranslations();
  const locale = useLocale();
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [products, setProducts] = useState(null);
  const [productId, setProductId] = useState(myBid?.product.id ? String(myBid.product.id) : "");
  const [price, setPrice] = useState(myBid ? String(myBid.price) : "");
  const [note, setNote] = useState(myBid?.note || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const unit = t(`units.${r.unit}`);

  useEffect(() => {
    authApi("/api/seller/products")
      .then((d) =>
        // Only products sold in the unit the buyer asked for
        setProducts(
          d.products.filter(
            (p) => p.status === "active" && (p.retail.unit === r.unit || (p.wholesale && p.wholesale.unit === r.unit && p.retail.unit === "kg"))
          )
        )
      )
      .catch(() => setProducts([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, []);

  if (myBid?.status === "not_chosen") return <p className="rounded-xl bg-stone-100 p-4 text-stone-600">{t("rfq.notChosen")}</p>;
  if (myBid?.status === "chosen") return <p className="rounded-xl bg-brand-light p-4 font-semibold text-brand-dark">{t("rfq.chosen")}</p>;
  if (r.status !== "open" || products === null) return null;
  if (products.length === 0) return <p className="rounded-xl bg-stone-100 p-4 text-stone-600">{t("rfq.noFitProduct", { unit })}</p>;

  const product = products.find((p) => String(p.id) === productId);
  const ownPrice = product ? (product.retail.unit === r.unit ? product.retail.price : product.wholesale.price) : null;

  async function run(fn) {
    setBusy(true);
    setError("");
    try {
      await fn();
      await onChange();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const send = () =>
    run(async () => {
      await authApi(`/api/requests/${r.id}/bid`, { method: "PUT", body: { product_id: Number(productId), price: Number(price), note: note || null } });
      setSent(true);
    });
  const withdraw = () => run(() => authApi(`/api/requests/${r.id}/bid`, { method: "DELETE" }));

  return (
    <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold">🤝 {t("rfq.yourOffer")}</h2>
      <label className="block">
        {t("rfq.chooseProduct")}
        <select aria-label={t("rfq.chooseProduct")} value={productId} onChange={(e) => setProductId(e.target.value)} className={field}>
          <option value="" />
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
      </label>
      {product && (
        <>
          <p>{t("rfq.yourPrice", { unit })}</p>
          <PriceButtons prices={rfqOfferPrices(ownPrice, r.max_price)} value={price} onChange={setPrice} />
          <label className="block">
            {t("rfq.note")}
            <input maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className={field} />
          </label>
        </>
      )}
      <ErrorText>{error}</ErrorText>
      {sent && <p className="font-semibold text-brand">{t("rfq.offerSent")}</p>}
      <button disabled={busy || !product || !price} onClick={send} className="w-full rounded-xl bg-gur py-3.5 text-lg font-bold text-white disabled:opacity-50">
        {myBid?.status === "active" ? t("rfq.updateOffer") : t("rfq.sendOffer")}
      </button>
      {myBid?.status === "active" && (
        <button disabled={busy} onClick={withdraw} className="w-full rounded-xl border border-stone-300 py-3 text-stone-600">
          {t("rfq.withdraw")}
        </button>
      )}
      <p className="text-sm text-stone-400">{formatNumber(r.qty, locale)} {unit}</p>
    </section>
  );
}

function GuestNote() {
  const t = useTranslations("rfq");
  const path = usePathname();
  return (
    <Link href={`/login?next=${encodeURIComponent(path)}`} className="block rounded-xl bg-gur-light p-4 text-center font-semibold text-gur">
      {t("sellerOnly")}
    </Link>
  );
}
