// Home: the first thing a farmer or buyer sees, so it must invite them in.
//   hero (buy / sell) -> trust -> categories -> wanted board -> featured -> seller invitation -> districts -> newest
import Link from "next/link";
import { getTranslations, getLocale } from "next-intl/server";
import { api } from "@/lib/api";
import { localName, formatNumber } from "@/lib/format";
import { categoryLook } from "@/lib/categoryLook";
import ProductGrid from "@/components/ProductGrid";
import FieldArt from "@/components/FieldArt";
import SellerPitch from "@/components/SellerPitch";

// Section heading with an optional "See all" link
function Section({ title, more, moreLabel, children }) {
  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-xl font-bold">{title}</h2>
        {more && (
          <Link href={more} className="font-semibold text-brand">
            {moreLabel} →
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export default async function Home() {
  const t = await getTranslations();
  const locale = await getLocale();

  const [featured, newest, { categories }, { districts }] = await Promise.all([
    api("/api/products?featured=true&limit=6"),
    api("/api/products?limit=6"),
    api("/api/categories"),
    api("/api/districts"),
  ]);

  // Districts that have products, most first
  const busyDistricts = districts
    .filter((d) => d.product_count > 0)
    .sort((a, b) => b.product_count - a.product_count)
    .slice(0, 12);

  const trust = [
    { icon: "✓", text: t("hero.trust1") },
    { icon: "🤝", text: t("hero.trust2") },
    { icon: "💵", text: t("hero.trust3") },
    { icon: "🚚", text: t("hero.trust4") },
  ];

  return (
    <div className="space-y-8">
      {/* Hero: two big doors, "I want to buy" and "I want to sell" */}
      {/* The fields picture sits below the words (not behind them), so text always stays readable */}
      <section className="-mx-4 -mt-4 overflow-hidden bg-gradient-to-b from-brand-light via-green-50 to-page px-5 pt-7 text-center sm:mx-0 sm:mt-0 sm:rounded-3xl">
        <h1 className="relative text-3xl leading-tight font-bold text-brand-dark sm:text-4xl">{t("hero.title")}</h1>
        <p className="relative mx-auto mt-3 max-w-md text-lg text-stone-700">{t("hero.text")}</p>
        <div className="relative mx-auto mt-6 grid max-w-md grid-cols-2 gap-3">
          <Link href="/products" className="rounded-2xl bg-brand py-4 text-lg font-bold text-white shadow-lg shadow-green-900/20 active:scale-[0.98]">
            🛒 {t("hero.buy")}
          </Link>
          <Link href="/seller" className="rounded-2xl bg-gur py-4 text-lg font-bold text-white shadow-lg shadow-amber-900/20 active:scale-[0.98]">
            🌾 {t("hero.sell")}
          </Link>
        </div>
        {newest.total > 0 && (
          <p className="relative mt-4 text-sm font-semibold text-brand-dark/80">
            {t("hero.stats", { products: formatNumber(newest.total, locale), districts: formatNumber(busyDistricts.length, locale) })}
          </p>
        )}
        <FieldArt className="-mx-5 mt-4 block h-28 w-[calc(100%+2.5rem)] max-w-none" />
      </section>

      {/* Why people can trust it */}
      <section className="-mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {trust.map((x) => (
          <p key={x.text} className="flex items-center gap-2 rounded-2xl bg-white p-3 text-sm font-semibold shadow-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-light text-lg text-brand-dark">{x.icon}</span>
            {x.text}
          </p>
        ))}
      </section>

      {/* Categories as big picture tiles */}
      <Section title={t("home.categories")}>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {categories.map((c) => {
            const look = categoryLook(c.name_en);
            return (
              <Link key={c.id} href={`/products?category_id=${c.id}`} className="flex flex-col items-center rounded-2xl bg-white p-3 text-center shadow-sm active:scale-[0.97]">
                <span className={`flex h-14 w-14 items-center justify-center rounded-full text-3xl ${look.bg}`} aria-hidden="true">
                  {look.icon}
                </span>
                <span className="mt-2 leading-tight font-semibold">{localName(c, locale)}</span>
                {c.product_count > 0 && <span className="text-xs text-stone-400">{t("search.results", { count: c.product_count })}</span>}
              </Link>
            );
          })}
        </div>
      </Section>

      {/* FR-17: wanted board, like a trader calling out at the haat */}
      <Link href="/requests" className="flex items-center gap-4 rounded-3xl bg-gradient-to-r from-gur to-amber-600 p-5 text-white shadow-md active:scale-[0.99]">
        <span className="text-4xl" aria-hidden="true">
          📢
        </span>
        <span className="text-lg leading-snug font-semibold">{t("rfq.banner").replace("📢 ", "")} →</span>
      </Link>

      {featured.products.length > 0 && (
        <Section title={`★ ${t("home.featured")}`}>
          <ProductGrid products={featured.products} />
        </Section>
      )}

      {/* Invitation for farmers and makers */}
      <SellerPitch />

      {busyDistricts.length > 0 && (
        <Section title={t("home.districts")}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {busyDistricts.map((d) => (
              <Link key={d.id} href={`/products?district_id=${d.id}`} className="rounded-2xl bg-white p-3 shadow-sm active:scale-[0.98]">
                <span className="font-bold">📍 {localName(d, locale)}</span>
                <span className="block text-sm text-stone-500">{d.famous_products || t("search.results", { count: d.product_count })}</span>
              </Link>
            ))}
          </div>
        </Section>
      )}

      <Section title={t("home.newest")} more="/products" moreLabel={t("common.seeAll")}>
        {newest.products.length ? <ProductGrid products={newest.products} /> : <p className="text-stone-500">{t("home.empty")}</p>}
      </Section>
    </div>
  );
}
