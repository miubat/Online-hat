// Search, browse and filter (FR-11, FR-12, FR-13).
// The filter form is a plain GET form: it works on slow phones even before JavaScript loads.
import Link from "next/link";
import { getTranslations, getLocale } from "next-intl/server";
import { api } from "@/lib/api";
import { localName } from "@/lib/format";
import ProductGrid from "@/components/ProductGrid";
import DistrictPicker from "@/components/DistrictPicker";
import CategoryHeader, { findCategory } from "@/components/CategoryHeader";

// Query keys we pass on to the API
const KEYS = ["q", "district_id", "category_id", "min_price", "max_price", "type", "verified", "min_rating", "sort", "page"];
const PAGE_SIZE = 20;

export async function generateMetadata() {
  const t = await getTranslations("search");
  return { title: t("title") };
}

export default async function ProductsPage({ searchParams }) {
  const t = await getTranslations();
  const locale = await getLocale();
  const params = await searchParams;

  // Keep only known keys that have a value
  const query = new URLSearchParams();
  for (const key of KEYS) {
    const v = params[key];
    if (typeof v === "string" && v.trim()) query.set(key, v.trim());
  }
  const page = Number(query.get("page")) || 1;

  const [result, { categories }, { districts }] = await Promise.all([
    api(`/api/products?${query}&limit=${PAGE_SIZE}`).catch((err) => {
      if (err.status === 400) return { products: [], total: 0 }; // bad filter value: show nothing
      throw err;
    }),
    api("/api/categories"),
    api("/api/districts"),
  ]);

  const pageLink = (n) => {
    const q = new URLSearchParams(query);
    q.set("page", n);
    return `/products?${q}`;
  };
  const hasFilters = KEYS.some((k) => k !== "q" && k !== "page" && query.get(k));
  // Open the filter box only for real filters; a category alone is shown on top, so products stay in view
  const openFilters = KEYS.some((k) => !["q", "page", "category_id"].includes(k) && query.get(k));
  const field = "mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5";
  const sortedDistricts = [...districts].sort((a, b) => localName(a, locale).localeCompare(localName(b, locale), locale));

  // Mango chosen -> { top: Fruits, chosen: Mango }
  const category = findCategory(categories, query.get("category_id"));

  return (
    <div className="space-y-4">
      {category && <CategoryHeader top={category.top} chosen={category.chosen} query={query.toString()} locale={locale} t={t} />}

      <form action="/products" className="space-y-3">
        <input
          type="search"
          name="q"
          defaultValue={query.get("q") || ""}
          placeholder={t("home.searchPlaceholder")}
          className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-lg"
        />

        <details open={openFilters} className="rounded-xl bg-white p-3 shadow-sm">
          <summary className="cursor-pointer font-semibold">{t("search.filters")}</summary>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="col-span-2 sm:col-span-1">
              {t("search.district")}
              <DistrictPicker districts={sortedDistricts} defaultId={query.get("district_id") || ""} className={field} />
            </label>
            <label className="col-span-2 sm:col-span-1">
              {t("search.category")}
              <select aria-label={t("search.category")} name="category_id" defaultValue={query.get("category_id") || ""} className={field}>
                <option value="">{t("search.any")}</option>
                {categories.map((c) => (
                  <optgroup key={c.id} label={localName(c, locale)}>
                    <option value={c.id}>{localName(c, locale)}</option>
                    {c.children.map((k) => (
                      <option key={k.id} value={k.id}>
                        {localName(k, locale)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label>
              {t("search.minPrice")}
              <input name="min_price" type="number" min="0" inputMode="numeric" defaultValue={query.get("min_price") || ""} className={field} />
            </label>
            <label>
              {t("search.maxPrice")}
              <input name="max_price" type="number" min="0" inputMode="numeric" defaultValue={query.get("max_price") || ""} className={field} />
            </label>
            <label>
              {t("search.minRating")}
              <select aria-label={t("search.minRating")} name="min_rating" defaultValue={query.get("min_rating") || ""} className={field}>
                <option value="">{t("search.any")}</option>
                <option value="4">★ 4+</option>
                <option value="3">★ 3+</option>
              </select>
            </label>
            <label>
              {t("search.sort")}
              <select aria-label={t("search.sort")} name="sort" defaultValue={query.get("sort") || "newest"} className={field}>
                <option value="newest">{t("search.sortNewest")}</option>
                <option value="price_asc">{t("search.sortPriceAsc")}</option>
                <option value="price_desc">{t("search.sortPriceDesc")}</option>
              </select>
            </label>
            <label className="col-span-2 flex items-center gap-2">
              <input type="checkbox" name="type" value="wholesale" defaultChecked={query.get("type") === "wholesale"} className="h-5 w-5 accent-brand" />
              {t("search.wholesaleOnly")}
            </label>
            <label className="col-span-2 flex items-center gap-2">
              <input type="checkbox" name="verified" value="true" defaultChecked={query.get("verified") === "true"} className="h-5 w-5 accent-brand" />
              {t("search.verifiedOnly")}
            </label>
          </div>
        </details>

        <div className="flex gap-2">
          <button className="flex-1 rounded-xl bg-brand py-3 text-lg font-semibold text-white">{t("search.apply")}</button>
          {(hasFilters || query.get("q")) && (
            <Link href="/products" className="rounded-xl bg-white px-5 py-3 text-lg shadow-sm">
              {t("search.clear")}
            </Link>
          )}
        </div>
      </form>

      <p className="text-stone-500">{t("search.results", { count: result.total })}</p>
      {result.products.length ? (
        <ProductGrid products={result.products} />
      ) : (
        <div className="py-8 text-center">
          {/* A category with nothing yet: say so, and let the buyer ask sellers for it */}
          <p className="text-stone-500">{category ? t("search.emptyCategory") : t("search.noResults")}</p>
          {category && (
            <Link href="/requests/new" className="mt-4 inline-block rounded-xl bg-gur px-5 py-3 font-semibold text-white">
              📢 {t("districts.askRequest")}
            </Link>
          )}
        </div>
      )}

      <div className="flex justify-between">
        {page > 1 ? (
          <Link href={pageLink(page - 1)} className="rounded-lg bg-white px-4 py-2 shadow-sm">
            ← {t("search.prev")}
          </Link>
        ) : (
          <span />
        )}
        {page * PAGE_SIZE < result.total && (
          <Link href={pageLink(page + 1)} className="rounded-lg bg-white px-4 py-2 shadow-sm">
            {t("search.next")} →
          </Link>
        )}
      </div>
    </div>
  );
}
