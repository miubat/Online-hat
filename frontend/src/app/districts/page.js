// FR-11: all 64 districts, grouped by division. Tap one to see everything on sale there.
import { getTranslations, getLocale } from "next-intl/server";
import { api } from "@/lib/api";
import DistrictTile from "@/components/DistrictTile";

export async function generateMetadata() {
  const t = await getTranslations("districts");
  return { title: t("title") };
}

export default async function DistrictsPage() {
  const t = await getTranslations();
  const locale = await getLocale();
  const { districts } = await api("/api/districts");

  // { Dhaka: [...], Rajshahi: [...] } in the order the API gives
  const byDivision = {};
  for (const d of districts) (byDivision[d.division] ||= []).push(d);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">📍 {t("districts.title")}</h1>
        <p className="mt-1 text-stone-600">{t("districts.hint")}</p>
      </div>

      {Object.entries(byDivision).map(([division, list]) => {
        // Districts with products first, so the busy ones are easy to see
        const sorted = [...list].sort((a, b) => b.product_count - a.product_count);
        return (
          <section key={division}>
            <h2 className="mb-2 text-lg font-bold text-brand-dark">{t(`districts.division.${division}`)}</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {sorted.map((d) => (
                <DistrictTile key={d.id} d={d} locale={locale} t={t} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
