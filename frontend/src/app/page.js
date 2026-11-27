// Home: featured, categories, districts, newest (FR-11 browse)
import Link from "next/link";
import { getTranslations, getLocale } from "next-intl/server";
import { api } from "@/lib/api";
import { localName, formatNumber } from "@/lib/format";
import ProductGrid from "@/components/ProductGrid";

// Section heading with an optional "See all" link
function Section({ title, more, moreLabel, children }) {
  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-xl font-bold">{title}</h2>
        {more && (
          <Link href={more} className="text-brand">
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

  return (
    <div className="space-y-7">
      <section className="rounded-2xl bg-brand-light p-5">
        <h1 className="text-2xl font-bold text-brand-dark">{t("app.tagline")}</h1>
        <p className="mt-1 text-stone-600">{t("app.description")}</p>
      </section>

      {/* FR-17: wanted board, like a trader calling out at the haat */}
      <Link href="/requests" className="block rounded-2xl bg-gur p-4 text-lg font-semibold text-white">
        {t("rfq.banner")} →
      </Link>

      {featured.products.length > 0 && (
        <Section title={t("home.featured")}>
          <ProductGrid products={featured.products} />
        </Section>
      )}

      <Section title={t("home.categories")}>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/products?category_id=${c.id}`}
              className="rounded-full bg-white px-4 py-2 font-medium shadow-sm active:bg-brand-light"
            >
              {localName(c, locale)}
              {c.product_count > 0 && (
                <span className="ml-1 text-sm text-stone-400">({formatNumber(c.product_count, locale)})</span>
              )}
            </Link>
          ))}
        </div>
      </Section>

      {busyDistricts.length > 0 && (
        <Section title={t("home.districts")}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {busyDistricts.map((d) => (
              <Link key={d.id} href={`/products?district_id=${d.id}`} className="rounded-xl bg-white p-3 shadow-sm">
                <span className="font-semibold">📍 {localName(d, locale)}</span>
                <span className="block text-sm text-stone-500">
                  {d.famous_products || t("search.results", { count: d.product_count })}
                </span>
              </Link>
            ))}
          </div>
        </Section>
      )}

      <Section title={t("home.newest")} more="/products" moreLabel={t("common.seeAll")}>
        {newest.products.length ? (
          <ProductGrid products={newest.products} />
        ) : (
          <p className="text-stone-500">{t("home.empty")}</p>
        )}
      </Section>
    </div>
  );
}
