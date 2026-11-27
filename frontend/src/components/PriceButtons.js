"use client";
// Big tap-to-pick price buttons + a box to type your own (FR-27, NFR-10)
import { useTranslations, useLocale } from "next-intl";
import { formatNumber } from "@/lib/format";

export default function PriceButtons({ prices, value, onChange }) {
  const t = useTranslations("buy");
  const locale = useLocale();

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {prices.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(String(p))}
            className={`min-w-24 flex-1 rounded-xl border-2 py-3 text-xl font-bold ${
              Number(value) === p ? "border-gur bg-gur text-white" : "border-gur/40 bg-white text-gur"
            }`}
          >
            ৳{formatNumber(p, locale)}
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 text-stone-500">
        {t("orType")}
        <span className="text-xl">৳</span>
        <input
          type="number"
          inputMode="decimal"
          min="1"
          step="0.01"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-32 rounded-lg border border-stone-300 px-3 py-2 text-xl text-stone-900"
        />
      </label>
    </div>
  );
}
