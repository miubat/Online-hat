// FR-11: one district tile, used on the home page and the districts page
import Link from "next/link";
import { localName } from "@/lib/format";

// One district: name, how many products (or "coming soon"), famous produce
export default function DistrictTile({ d, locale, t }) {
  const busy = d.product_count > 0;
  return (
    <Link
      href={`/districts/${d.id}`}
      className={`rounded-2xl p-3 shadow-sm active:scale-[0.98] ${busy ? "bg-white" : "bg-stone-100 text-stone-500"}`}
    >
      <span className="flex items-baseline justify-between gap-1">
        <span className="font-bold">{localName(d, locale)}</span>
        {busy ? (
          <span className="shrink-0 rounded-full bg-brand-light px-2 text-sm font-semibold text-brand-dark">
            {t("search.results", { count: d.product_count })}
          </span>
        ) : (
          <span className="shrink-0 text-xs">{t("districts.soon")}</span>
        )}
      </span>
      {d.famous_products && <span className="mt-0.5 block text-sm text-stone-500">{d.famous_products}</span>}
    </Link>
  );
}
