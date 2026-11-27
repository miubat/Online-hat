// One product: photos, retail + wholesale price, seller, reviews, add to cart.
// FR-09: share to Facebook. The page has Open Graph tags, so the post shows photo, name and price.
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations, getLocale } from "next-intl/server";
import { apiOrNull } from "@/lib/api";
import { formatPrice, formatNumber, formatDate } from "@/lib/format";
import Rating from "@/components/Rating";
import AddToCart from "@/components/AddToCart";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

// Facebook preview: photo, name, price
export async function generateMetadata({ params }) {
  const { id } = await params;
  const data = await apiOrNull(`/api/products/${id}`);
  if (!data) return {};

  const p = data.product;
  const description = `৳${p.retail.price} / ${p.retail.unit} · ${p.shop.name} · ${p.shop.district_bn}`;
  return {
    title: p.title,
    description,
    openGraph: {
      title: p.title,
      description,
      type: "website",
      url: `/products/${p.id}`,
      images: p.images.slice(0, 1).map((i) => i.url),
    },
  };
}

export default async function ProductPage({ params }) {
  const { id } = await params;
  const t = await getTranslations();
  const locale = await getLocale();

  const [data, reviewData] = await Promise.all([apiOrNull(`/api/products/${id}`), apiOrNull(`/api/products/${id}/reviews`)]);
  if (!data) notFound();

  const p = data.product;
  const reviews = reviewData?.reviews || [];
  const unit = (u) => t(`units.${u}`);
  const district = locale === "en" ? p.shop.district_en : p.shop.district_bn;
  const shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`${SITE_URL}/products/${p.id}`)}`;

  return (
    <article className="space-y-4">
      {/* Photos: swipe sideways */}
      <div className="-mx-4 flex snap-x snap-mandatory overflow-x-auto">
        {p.images.map((img) => (
          // eslint-disable-next-line @next/next/no-img-element -- photos come from our API
          <img key={img.id} src={img.url} alt={p.title} className="aspect-square w-full shrink-0 snap-center object-cover" />
        ))}
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl font-bold leading-snug">{p.title}</h1>
        <Rating rating={p.rating} />
      </div>

      {/* Prices (FR-07) */}
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <p className="text-sm text-stone-500">{t("product.retail")}</p>
          <p className="text-2xl font-bold text-brand">
            {formatPrice(p.retail.price, locale)}
            <span className="text-base font-normal text-stone-500"> {t("product.perUnit", { unit: unit(p.retail.unit) })}</span>
          </p>
        </div>
        {p.wholesale && (
          <div className="rounded-xl bg-gur-light p-4">
            <p className="text-sm text-gur">{t("product.wholesale")}</p>
            <p className="text-2xl font-bold text-gur">
              {formatPrice(p.wholesale.price, locale)}
              <span className="text-base font-normal"> {t("product.perUnit", { unit: unit(p.wholesale.unit) })}</span>
            </p>
            <p className="text-sm text-gur">{t("product.minQty", { qty: formatNumber(p.wholesale.min_qty, locale), unit: unit(p.wholesale.unit) })}</p>
          </div>
        )}
      </div>

      <p className={p.stock > 0 ? "text-stone-600" : "font-semibold text-red-700"}>
        {p.stock > 0 ? t("product.stock", { qty: formatNumber(p.stock, locale), unit: unit(p.retail.unit) }) : t("product.outOfStock")}
      </p>

      {p.stock > 0 && (
        <AddToCart
          item={{
            product_id: p.id,
            title: p.title,
            price: p.retail.price,
            unit: p.retail.unit,
            image: p.images[0]?.url || null,
            stock: p.stock,
            shop: { name: p.shop.name, slug: p.shop.slug },
          }}
        />
      )}

      <a
        href={shareUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 rounded-xl bg-[#1877f2] py-3 font-semibold text-white"
      >
        <span aria-hidden="true" className="text-xl font-bold">f</span> {t("product.shareFacebook")}
      </a>

      {p.description && (
        <section className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="mb-1 font-bold">{t("product.description")}</h2>
          <p className="whitespace-pre-line text-stone-700">{p.description}</p>
        </section>
      )}

      {/* Seller */}
      <Link href={`/${p.shop.slug}`} className="block rounded-xl bg-white p-4 shadow-sm">
        <p className="text-sm text-stone-500">{t("product.seller")}</p>
        <p className="text-lg font-bold">
          {p.shop.name} {p.shop.verified && <span className="text-base text-brand">✓ {t("common.verified")}</span>}
        </p>
        <p className="text-stone-500">📍 {district}</p>
        <Rating rating={p.shop.rating} small />
        <p className="mt-1 text-brand">{t("product.visitShop")} →</p>
      </Link>

      {reviews.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">{t("product.reviews")}</h2>
          {reviews.map((r) => (
            <div key={r.id} className="rounded-xl bg-white p-3 shadow-sm">
              <p className="text-gur">{"★".repeat(r.rating)}<span className="text-stone-300">{"★".repeat(5 - r.rating)}</span></p>
              {r.comment && <p className="text-stone-700">{r.comment}</p>}
              <p className="text-sm text-stone-400">
                {r.reviewer_name || "—"} · {formatDate(r.created_at, locale)}
              </p>
            </div>
          ))}
        </section>
      )}
    </article>
  );
}
