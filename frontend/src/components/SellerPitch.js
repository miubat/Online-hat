// "Sell your produce all over the country" — the invitation for farmers and makers.
// Short version on the home page; full version (with reasons) on the seller page.
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { formatNumber } from "@/lib/format";

export default function SellerPitch({ full = false, action }) {
  const t = useTranslations("pitch");
  const locale = useLocale();
  const steps = [
    { icon: "📸", title: t("step1"), hint: t("step1Hint") },
    { icon: "৳", title: t("step2"), hint: t("step2Hint") },
    { icon: "📦", title: t("step3"), hint: t("step3Hint") },
  ];

  return (
    <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-amber-50 via-amber-100 to-orange-100 p-5 shadow-sm ring-1 ring-amber-200/60">
      <p className="inline-block rounded-full bg-white/80 px-3 py-1 text-sm font-semibold text-gur">🌾 {t("badge")}</p>
      <h2 className="mt-3 text-2xl leading-snug font-bold text-amber-950">{t("title")}</h2>
      <p className="mt-1 text-amber-900/80">{t("text")}</p>

      {/* 3 easy steps */}
      <ol className="mt-4 grid grid-cols-3 gap-2">
        {steps.map((s, i) => (
          <li key={s.title} className="rounded-2xl bg-white/90 p-3 text-center shadow-sm">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gur text-2xl font-bold text-white">{s.icon}</span>
            <span className="mt-2 block text-xs text-stone-400">{formatNumber(i + 1, locale)}</span>
            <span className="block font-bold leading-tight">{s.title}</span>
            <span className="mt-0.5 block text-xs text-stone-500">{s.hint}</span>
          </li>
        ))}
      </ol>

      {full && (
        <ul className="mt-4 space-y-2">
          {[t("why1"), t("why2"), t("why3"), t("why4")].map((why) => (
            <li key={why} className="flex items-start gap-2 rounded-xl bg-white/70 p-3">
              <span className="text-brand">✓</span>
              {why}
            </li>
          ))}
        </ul>
      )}

      <p className="mt-4 rounded-xl bg-brand px-4 py-2 text-center font-semibold text-white">🎁 {t("free")}</p>
      <div className="mt-3">
        {action || (
          <Link href="/seller" className="block rounded-2xl bg-gur py-4 text-center text-lg font-bold text-white shadow-md active:scale-[0.99]">
            {t("cta")} →
          </Link>
        )}
      </div>
    </section>
  );
}
