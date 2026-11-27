"use client";
// Featured products (FR-23): what the home page shows on top
import { useEffect, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { api } from "@/lib/api";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import { formatPrice } from "@/lib/format";
import { ErrorText, field } from "@/components/seller/ui";

export default function FeaturedPage() {
  const t = useTranslations("admin");
  const locale = useLocale();
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [featured, setFeatured] = useState([]);
  const [typed, setTyped] = useState("");
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");

  const loadFeatured = () => api("/api/products?featured=true&limit=50").then((d) => setFeatured(d.products)).catch(() => {});

  useEffect(() => {
    loadFeatured();
  }, []);

  async function search(e) {
    e.preventDefault();
    const d = await api(`/api/products?q=${encodeURIComponent(typed.trim())}&limit=20`).catch(() => ({ products: [] }));
    setResults(d.products);
  }

  async function setStar(product, on) {
    setError("");
    try {
      const d = await authApi(`/api/admin/products/${product.id}/${on ? "feature" : "unfeature"}`, { method: "POST", body: {} });
      setResults((list) => list?.map((p) => (p.id === product.id ? d.product : p)));
      await loadFeatured();
    } catch (err) {
      setError(errorText(err));
    }
  }

  const row = (p) => (
    <div key={p.id} className="flex items-center gap-3 py-2">
      {p.images[0] && (
        // eslint-disable-next-line @next/next/no-img-element -- our API photo
        <img src={p.images[0].url} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{p.title}</span>
        <span className="text-sm text-stone-500">
          {formatPrice(p.retail.price, locale)} · {p.shop.name}
        </span>
      </span>
      {p.featured ? (
        <button onClick={() => setStar(p, false)} className="shrink-0 rounded-lg bg-stone-100 px-3 py-1.5">
          {t("featured.unfeature")}
        </button>
      ) : (
        <button onClick={() => setStar(p, true)} className="shrink-0 rounded-lg bg-gur-light px-3 py-1.5 font-semibold text-gur">
          {t("featured.feature")}
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <section className="divide-y divide-stone-100 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="pb-2 font-bold">★ {t("featured.current")}</h2>
        {featured.length ? featured.map(row) : <p className="pt-2 text-stone-500">{t("featured.none")}</p>}
      </section>

      <form onSubmit={search} className="flex gap-2">
        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t("featured.find")} className={`${field} mt-0`} />
        <button className="rounded-xl bg-brand px-4 font-semibold text-white">{t("search")}</button>
      </form>
      <ErrorText>{error}</ErrorText>
      {results && (
        <section className="divide-y divide-stone-100 rounded-2xl bg-white p-4 shadow-sm">
          {results.length ? results.map(row) : <p className="text-stone-500">{t("empty")}</p>}
        </section>
      )}
    </div>
  );
}
