// Shop page at site.com/<shop-link> (FR-04): shop info, products, reviews
import { notFound } from "next/navigation";
import { getTranslations, getLocale } from "next-intl/server";
import { api, apiOrNull } from "@/lib/api";
import { formatDate } from "@/lib/format";
import ProductGrid from "@/components/ProductGrid";
import Rating from "@/components/Rating";

// Shop links are lowercase letters, numbers and dashes; anything else is not a shop
const SLUG = /^[a-z0-9-]{1,60}$/i;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  if (!SLUG.test(slug)) return {};
  const data = await apiOrNull(`/api/shops/${slug}`);
  if (!data) return {};
  return {
    title: data.shop.shop_name,
    description: data.shop.bio || undefined,
    // No shop photo: keep the Kheto share image from the layout
    openGraph: { title: data.shop.shop_name, ...(data.shop.photo ? { images: [data.shop.photo] } : {}) },
  };
}

export default async function ShopPage({ params }) {
  const { slug } = await params;
  if (!SLUG.test(slug)) notFound();

  const t = await getTranslations();
  const locale = await getLocale();

  const data = await apiOrNull(`/api/shops/${slug}`);
  if (!data) notFound();

  const [{ products }, { reviews }] = await Promise.all([
    api(`/api/products?shop=${slug}&limit=50`),
    api(`/api/shops/${slug}/reviews`),
  ]);
  const shop = data.shop;

  return (
    <div className="space-y-5">
      <section className="flex gap-4 rounded-2xl bg-white p-4 shadow-sm">
        {shop.photo && (
          // eslint-disable-next-line @next/next/no-img-element -- photos come from our API
          <img src={shop.photo} alt={shop.shop_name} className="h-20 w-20 shrink-0 rounded-xl object-cover" />
        )}
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl font-bold">
            {shop.shop_name} {shop.verified && <span className="text-base text-brand">✓ {t("common.verified")}</span>}
          </h1>
          <p className="text-stone-500">
            📍 {shop.upazila ? `${shop.upazila}, ` : ""}
            {locale === "en" ? shop.district_en : shop.district_bn}
          </p>
          <Rating rating={shop.rating} small />
        </div>
      </section>

      {shop.bio && <p className="whitespace-pre-line rounded-xl bg-white p-4 text-stone-700 shadow-sm">{shop.bio}</p>}

      <section>
        <h2 className="mb-3 text-xl font-bold">{t("shop.products")}</h2>
        {products.length ? <ProductGrid products={products} /> : <p className="text-stone-500">{t("home.empty")}</p>}
      </section>

      {reviews.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xl font-bold">{t("shop.reviews")}</h2>
          {reviews.map((r) => (
            <div key={r.id} className="rounded-xl bg-white p-3 shadow-sm">
              <p className="text-gur">
                {"★".repeat(r.rating)}
                <span className="text-stone-300">{"★".repeat(5 - r.rating)}</span>
                <span className="ml-2 text-sm text-stone-500">{r.product.title}</span>
              </p>
              {r.comment && <p className="text-stone-700">{r.comment}</p>}
              <p className="text-sm text-stone-400">
                {r.reviewer_name || "—"} · {formatDate(r.created_at, locale)}
              </p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
