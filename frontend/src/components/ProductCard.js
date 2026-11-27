// One product in a list: photo, name, price, district, badges
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { formatPrice } from "@/lib/format";
import Rating from "./Rating";

export default function ProductCard({ product }) {
  const t = useTranslations();
  const locale = useLocale();
  const photo = product.images[0]?.url;
  const district = locale === "en" ? product.shop.district_en : product.shop.district_bn;

  return (
    <Link href={`/products/${product.id}`} className="block overflow-hidden rounded-2xl bg-white shadow-sm active:scale-[0.99]">
      <div className="aspect-square bg-stone-100">
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element -- photos come from our API
          <img src={photo} alt={product.title} loading="lazy" className="h-full w-full object-cover" />
        )}
      </div>
      <div className="space-y-1 p-3">
        <h3 className="line-clamp-2 font-semibold leading-snug">{product.title}</h3>
        <p className="text-lg font-bold text-brand">
          {formatPrice(product.retail.price, locale)}
          <span className="text-sm font-normal text-stone-500"> / {t(`units.${product.retail.unit}`)}</span>
        </p>
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-stone-500">
          <span>📍 {district}</span>
          {product.shop.verified && <span className="text-brand">✓ {t("common.verified")}</span>}
        </p>
        <Rating rating={product.shop.rating} small />
        <p className="flex flex-wrap gap-1">
          {product.wholesale && (
            <span className="rounded bg-gur-light px-2 py-0.5 text-xs font-medium text-gur">{t("product.wholesale")}</span>
          )}
          {product.negotiable && <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">🤝 {t("buy.dordamOn")}</span>}
        </p>
      </div>
    </Link>
  );
}
