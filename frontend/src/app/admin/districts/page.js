"use client";
// Districts (FR-23): set each district's famous products, shown on the home page
import { useEffect, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { api } from "@/lib/api";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import { localName } from "@/lib/format";

export default function DistrictsPage() {
  const locale = useLocale();
  const [districts, setDistricts] = useState([]);

  useEffect(() => {
    api("/api/districts").then((d) => setDistricts(d.districts)).catch(() => {});
  }, []);

  // Group by division, e.g. Rajshahi: Bogura, Natore, ...
  const divisions = [...new Set(districts.map((d) => d.division))];

  return (
    <div className="space-y-4">
      {divisions.map((division) => (
        <section key={division} className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="font-bold text-stone-500">{division}</h2>
          {districts
            .filter((d) => d.division === division)
            .sort((a, b) => localName(a, locale).localeCompare(localName(b, locale), locale))
            .map((d) => (
              <DistrictRow key={d.id} district={d} />
            ))}
        </section>
      ))}
    </div>
  );
}

function DistrictRow({ district }) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [value, setValue] = useState(district.famous_products || "");
  const [state, setState] = useState(""); // "" | "saved" | error text

  async function save(e) {
    e.preventDefault();
    try {
      await authApi(`/api/admin/districts/${district.id}`, { method: "PUT", body: { famous_products: value.trim() || null } });
      setState("saved");
    } catch (err) {
      setState(errorText(err));
    }
  }

  return (
    <form onSubmit={save} className="flex flex-wrap items-center gap-2">
      <span className="w-28 shrink-0 font-semibold">{localName(district, locale)}</span>
      <input
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setState("");
        }}
        maxLength={255}
        placeholder={t("districts.famousPlaceholder")}
        className="min-w-0 flex-1 rounded-lg border border-stone-300 px-3 py-2"
      />
      <button className="rounded-lg bg-stone-100 px-3 py-2">{t("save")}</button>
      {state && <span className={`w-full text-sm ${state === "saved" ? "text-brand" : "text-red-700"}`}>{state === "saved" ? t("districts.saved") : state}</span>}
    </form>
  );
}
