"use client";
// Sellers (FR-23): shop numbers at a glance; remove the Verified badge if needed
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import { formatNumber } from "@/lib/format";
import Rating from "@/components/Rating";
import { ErrorText, field } from "@/components/seller/ui";

const VERIFIED = [
  { value: "", key: "all" },
  { value: "true", key: "sellers.onlyVerified" },
  { value: "false", key: "sellers.onlyUnverified" },
];

export default function SellersPage() {
  const t = useTranslations("admin");
  const locale = useLocale();
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [filters, setFilters] = useState({ q: "", verified: "", page: 1 });
  const [typed, setTyped] = useState("");
  const [sellers, setSellers] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const q = new URLSearchParams({ page: filters.page });
    if (filters.q) q.set("q", filters.q);
    if (filters.verified) q.set("verified", filters.verified);
    authApi(`/api/admin/sellers?${q}`)
      .then((d) => setSellers(d.sellers))
      .catch((err) => setError(errorText(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload when filters change
  }, [filters]);

  async function unverify(s) {
    if (!window.confirm(t("sellers.unverifyConfirm", { shop: s.shop_name }))) return;
    setError("");
    try {
      await authApi(`/api/admin/sellers/${s.id}/unverify`, { method: "POST", body: {} });
      setSellers((list) => list.map((x) => (x.id === s.id ? { ...x, verified: false } : x)));
    } catch (err) {
      setError(errorText(err));
    }
  }

  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setFilters((f) => ({ ...f, q: typed.trim(), page: 1 }));
        }}
        className="flex gap-2"
      >
        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t("searchPlaceholder")} className={`${field} mt-0`} />
        <button className="rounded-xl bg-brand px-4 font-semibold text-white">{t("search")}</button>
      </form>
      <div className="flex gap-2">
        {VERIFIED.map((o) => (
          <button
            key={o.key}
            onClick={() => setFilters((f) => ({ ...f, verified: o.value, page: 1 }))}
            className={`rounded-full px-3 py-1.5 ${filters.verified === o.value ? "bg-stone-800 text-white" : "bg-white shadow-sm"}`}
          >
            {t(o.key)}
          </button>
        ))}
      </div>

      <ErrorText>{error}</ErrorText>
      {sellers?.length === 0 && <p className="text-stone-500">{t("empty")}</p>}
      {sellers?.map((s) => (
        <article key={s.id} className={`space-y-1 rounded-2xl p-4 shadow-sm ${s.suspended ? "bg-red-50" : "bg-white"}`}>
          <Link href={`/${s.slug}`} className="text-lg font-bold">
            {s.shop_name} {s.verified && <span className="text-base text-brand">✓</span>}
          </Link>
          <p className="text-stone-600">
            📍 {locale === "en" ? s.district_en : s.district_bn} ·{" "}
            <a href={`tel:${s.phone}`} className="text-brand">
              {s.phone}
            </a>
          </p>
          <p className="text-stone-600">
            {t("sellers.products", { count: formatNumber(s.product_count, locale) })} · {t("sellers.orders", { count: formatNumber(s.order_count, locale) })}
          </p>
          <Rating rating={s.rating} small />
          {s.suspended && <p className="font-semibold text-red-700">⛔ {t("users.suspended")}</p>}
          {s.verified && (
            <button onClick={() => unverify(s)} className="mt-1 rounded-lg border border-red-200 px-3 py-1.5 text-red-700">
              {t("sellers.unverify")}
            </button>
          )}
        </article>
      ))}

      <div className="flex justify-between">
        {filters.page > 1 ? (
          <button onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))} className="text-brand">
            {t("prevPage")}
          </button>
        ) : (
          <span />
        )}
        {sellers?.length === 20 && (
          <button onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))} className="text-brand">
            {t("nextPage")}
          </button>
        )}
      </div>
    </div>
  );
}
