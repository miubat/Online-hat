// "★ 4.5 (3 reviews)" or "No reviews yet"
import { useTranslations, useLocale } from "next-intl";
import { formatNumber } from "@/lib/format";

export default function Rating({ rating, small = false }) {
  const t = useTranslations("common");
  const locale = useLocale();
  const size = small ? "text-sm" : "text-base";

  if (!rating || rating.count === 0) return <p className={`${size} text-stone-400`}>{t("noRating")}</p>;

  return (
    <p className={`${size} text-stone-700`}>
      <span className="text-gur">★</span> {formatNumber(rating.avg, locale)}{" "}
      <span className="text-stone-500">({t("reviews", { count: rating.count })})</span>
    </p>
  );
}
