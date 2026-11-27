// One product in a list: photo (with tags), name, price, district, trust
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { formatPrice } from "@/lib/format";
import { categoryLook } from "@/lib/categoryLook";
import Rating from "./Rating";

export default function ProductCard({ product }) {
  const t = useTranslations();
  const locale = useLocale();
  const photo = product.images[0]?.url;
  const district = locale === "en" ? product.shop.district_en : product.shop.district_bn;
  const look = categoryLook(product.category.name_en);

  return (
    <Link
      href={`/products/${product.id}`}
      className="group block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-stone-100 transition active:scale-[0.98] hover:shadow-md"
    >
      <div className={`relative aspect-square ${photo ? "bg-stone-100" : look.bg}`}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- photos come from our API
          <img src={photo} alt={product.title} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
        ) : (
          <span className="flex h-full items-center justify-center text-6xl" aria-hidden="true">
            {look.icon}
          </span>
        )}
        {/* Tags on the photo */}
        <span className="absolute top-2 left-2 flex flex-col items-start gap-1">
          {product.negotiable && (
            <span className="rounded-full bg-white/95 px-2 py-0.5 text-xs font-semibold text-amber-800 shadow-sm">🤝 {t("buy.dordamOn")}</span>
          )}
          {product.wholesale && <span className="rounded-full bg-gur px-2 py-0.5 text-xs font-semibold text-white shadow-sm">{t("product.wholesale")}</span>}
        </span>
        {product.shop.verified && (
          <span className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-brand text-sm text-white shadow" title={t("common.verified")}>
            ✓
          </span>
        )}
      </div>
      <div className="space-y-1 p-3">
        <h3 className="line-clamp-2 leading-snug font-semibold">{product.title}</h3>
        <p className="text-xl font-bold text-brand">
          {formatPrice(product.retail.price, locale)}
          <span className="text-sm font-normal text-stone-500"> / {t(`units.${product.retail.unit}`)}</span>
        </p>
        <p className="truncate text-sm text-stone-500">
          📍 {district} · {product.shop.name}
        </p>
        <Rating rating={product.shop.rating} small />
      </div>
    </Link>
  );
}
