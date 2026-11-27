// One wanted-board request: "📢 50 mon Miniket rice needed" + district, date, max price, offers
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { formatNumber, formatDate, localName } from "@/lib/format";

const STATUS_COLORS = {
  open: "bg-amber-100 text-amber-800",
  closed: "bg-brand-light text-brand-dark",
  cancelled: "bg-stone-200 text-stone-600",
  expired: "bg-stone-200 text-stone-600",
};

export default function RequestCard({ request: r }) {
  const t = useTranslations();
  const locale = useLocale();
  const unit = t(`units.${r.unit}`);

  return (
    <Link href={`/requests/${r.id}`} className="block space-y-1.5 rounded-2xl bg-white p-4 shadow-sm active:scale-[0.99]">
      <p className="text-lg leading-snug font-bold">📢 {t("rfq.need", { qty: formatNumber(r.qty, locale), unit, title: r.title })}</p>
      <p className="flex flex-wrap gap-x-3 text-stone-600">
        {r.district && <span>📍 {localName(r.district, locale)}</span>}
        {r.needed_by && <span>⏰ {t("rfq.by", { date: formatDate(r.needed_by, locale) })}</span>}
        {r.max_price && <span>💰 {t("rfq.maxPrice", { price: formatNumber(r.max_price, locale), unit })}</span>}
      </p>
      <p className="flex items-center justify-between gap-2 text-sm">
        <span className="text-stone-500">
          {r.is_mine ? t("rfq.mine") : t("rfq.from", { name: r.buyer_name || "—" })} · {t("rfq.offers", { count: r.bid_count })}
        </span>
        <span className={`rounded-full px-2.5 py-0.5 font-semibold ${STATUS_COLORS[r.status]}`}>{t(`rfq.status.${r.status}`)}</span>
      </p>
    </Link>
  );
}
