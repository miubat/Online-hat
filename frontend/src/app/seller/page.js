"use client";
// Seller home: open the shop first; then shop link, new orders, verification and quick links
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import SellerGate from "@/components/seller/SellerGate";
import ShopForm from "@/components/seller/ShopForm";
import { card, ErrorText } from "@/components/seller/ui";

export default function SellerHomePage() {
  return (
    <SellerGate>
      <SellerHome />
    </SellerGate>
  );
}

function SellerHome() {
  const t = useTranslations("seller");
  const tDordam = useTranslations("dordam");
  const tRfq = useTranslations("rfq");
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [shop, setShop] = useState(undefined); // undefined = loading, null = no shop yet
  const [newOrders, setNewOrders] = useState(0);
  const [verification, setVerification] = useState(null);
  const [bargains, setBargains] = useState(0); // waiting for my answer
  const [error, setError] = useState("");

  useEffect(() => {
    authApi("/api/seller/shop")
      .then((d) => setShop(d.shop))
      .catch((err) => (err.status === 404 ? setShop(null) : setError(errorText(err))));
    authApi("/api/seller/orders?status=pending").then((d) => setNewOrders(d.orders.length)).catch(() => {});
    authApi("/api/seller/verification").then((d) => setVerification(d.verification)).catch(() => {});
    authApi("/api/offers?as=seller").then((d) => setBargains(d.offers.filter((o) => o.my_turn).length)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, []);

  if (error) return <ErrorText>{error}</ErrorText>;
  if (shop === undefined) return null;

  // First time: open the shop
  if (shop === null) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">🏪 {t("setupTitle")}</h1>
        <p className="text-stone-600">{t("setupHint")}</p>
        <ShopForm shop={null} onSaved={setShop} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">{shop.shop_name}</h1>
        {/* Retail / wholesale / both: tap to change in the shop settings */}
        <Link href="/seller/shop" className="mt-1 inline-block rounded-full bg-brand-light px-3 py-1 text-sm font-semibold text-brand-dark">
          {t(`typeBadge.${shop.sell_type}`)}
        </Link>
      </div>
      <ShopLink slug={shop.slug} />

      {/* Wholesale sellers: big buyers' requests come first */}
      {shop.sell_type !== "retail" && (
        <Link href="/requests" className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-gur to-amber-600 p-4 text-lg font-bold text-white">
          <span className="text-3xl" aria-hidden="true">
            📢
          </span>
          {t("wholesaleBoard")} →
        </Link>
      )}
      <VerifyStatus shop={shop} verification={verification} />

      {newOrders > 0 && (
        <Link href="/seller/orders" className="block rounded-2xl bg-gur p-4 text-lg font-bold text-white">
          🔔 {t("newOrders", { count: newOrders })} →
        </Link>
      )}

      {bargains > 0 && (
        <Link href="/dordam" className="block rounded-2xl border-2 border-gur bg-gur-light p-4 text-lg font-bold text-gur">
          🤝 {tDordam("yourTurnCount", { count: bargains })} →
        </Link>
      )}

      <Link href="/seller/products/new" className="block rounded-2xl bg-brand p-4 text-center text-lg font-bold text-white">
        ＋ {t("addProduct")}
      </Link>

      <div className="grid grid-cols-2 gap-3">
        {[
          { href: "/seller/products", icon: "📦", label: t("myProducts") },
          { href: "/seller/orders", icon: "🧾", label: t("orders") },
          { href: "/seller/shop", icon: "🏪", label: t("editShop") },
          { href: "/seller/verification", icon: "✅", label: t("verification") },
          { href: "/requests", icon: "📢", label: tRfq("title") },
          { href: "/dordam", icon: "🤝", label: tDordam("title") },
        ].map((l) => (
          <Link key={l.href} href={l.href} className="rounded-2xl bg-white p-4 text-center shadow-sm">
            <span className="block text-3xl">{l.icon}</span>
            <span className="font-semibold">{l.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

// site.com/<slug> with a copy button, to post on Facebook
function ShopLink({ slug }) {
  const t = useTranslations("seller");
  const [copied, setCopied] = useState(false);
  const url = typeof window === "undefined" ? `/${slug}` : `${window.location.origin}/${slug}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // clipboard blocked: the link is still visible to copy by hand
    }
  }

  return (
    <div className={card}>
      <p className="text-sm text-stone-500">{t("shopLink")}</p>
      <p className="font-mono break-all" dir="ltr">
        {url}
      </p>
      <div className="flex gap-2">
        <button onClick={copy} className="flex-1 rounded-lg bg-brand-light py-2 font-semibold text-brand-dark">
          {copied ? t("copied") : t("copy")}
        </button>
        <Link href={`/${slug}`} className="flex-1 rounded-lg bg-stone-100 py-2 text-center font-semibold">
          {t("viewShop")}
        </Link>
      </div>
    </div>
  );
}

function VerifyStatus({ shop, verification }) {
  const t = useTranslations("seller.verify");
  const status = shop.verified ? "approved" : verification?.status === "pending" ? "pending" : verification?.status === "rejected" ? "rejected" : "none";
  const colors = {
    approved: "bg-brand-light text-brand-dark",
    pending: "bg-amber-100 text-amber-800",
    rejected: "bg-red-50 text-red-700",
    none: "bg-stone-100 text-stone-700",
  };

  return (
    <Link href="/seller/verification" className={`block rounded-2xl p-4 ${colors[status]}`}>
      {t(status, { note: verification?.note || "" })} {status !== "approved" && "→"}
    </Link>
  );
}
