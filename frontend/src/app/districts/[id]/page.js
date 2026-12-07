// FR-11: one district. Everything on sale there, category by category, so nobody has to search.
//   name + famous produce -> category chips (jump down) -> one section per category
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations, getLocale } from "next-intl/server";
import { apiOrNull } from "@/lib/api";
import { localName, formatNumber } from "@/lib/format";
import { categoryLook } from "@/lib/categoryLook";
import ProductGrid from "@/components/ProductGrid";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const data = await apiOrNull(`/api/districts/${id}`);
  if (!data) return {};
  const locale = await getLocale();
  return { title: localName(data.district, locale) };
}

export default async function DistrictPage({ params }) {
  const { id } = await params;
  const data = await apiOrNull(`/api/districts/${id}`);
  if (!data) notFound();

  const t = await getTranslations();
  const locale = await getLocale();
  const { district, categories } = data;

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-b from-brand-light to-green-50 p-5">
        <Link href="/districts" className="text-sm font-semibold text-brand">
          ← {t("districts.allDistricts")}
        </Link>
        <h1 className="mt-1 text-3xl font-bold text-brand-dark">📍 {localName(district, locale)}</h1>
        <p className="text-stone-600">{t(`districts.division.${district.division}`)}</p>
        {district.famous_products && (
          <p className="mt-2">
            <span className="font-semibold">{t("districts.famous")}:</span> {district.famous_products}
          </p>
        )}
        {district.product_count > 0 && (
          <p className="mt-2 font-semibold text-brand-dark">{t("search.results", { count: district.product_count })}</p>
        )}
      </div>

      {categories.length === 0 ? (
        <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
          <p className="text-stone-500">{t("districts.empty")}</p>
          <Link href="/requests/new" className="mt-4 inline-block rounded-xl bg-gur px-5 py-3 font-semibold text-white">
            📢 {t("districts.askRequest")}
          </Link>
        </div>
      ) : (
        <>
          {/* Category chips: tap to jump to that section */}
          <nav aria-label={t("districts.available")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            {categories.map((c) => (
              <a key={c.id} href={`#cat-${c.id}`} className="flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-2 font-semibold shadow-sm">
                <span aria-hidden="true">{categoryLook(c.name_en).icon}</span>
                {localName(c, locale)}
                <span className="text-sm text-stone-400">({formatNumber(c.total, locale)})</span>
              </a>
            ))}
          </nav>

          {categories.map((c) => (
            <section key={c.id} id={`cat-${c.id}`} className="scroll-mt-20">
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="text-xl font-bold">
                  <span aria-hidden="true">{categoryLook(c.name_en).icon}</span> {localName(c, locale)}
                </h2>
                {c.total > c.products.length && (
                  <Link href={`/products?district_id=${district.id}&category_id=${c.id}`} className="font-semibold text-brand">
                    {t("districts.seeAll", { count: formatNumber(c.total, locale) })} →
                  </Link>
                )}
              </div>
              <ProductGrid products={c.products} />
            </section>
          ))}
        </>
      )}
    </div>
  );
}
