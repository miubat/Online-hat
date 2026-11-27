"use client";
// Post a need (FR-17): what, how much (big unit buttons), where from, by when, highest price
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { api } from "@/lib/api";
import { session, useSaved } from "@/lib/store";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import { localName } from "@/lib/format";
import NeedLogin from "@/components/NeedLogin";
import { field, card, primaryButton, BackLink, ErrorText } from "@/components/seller/ui";

const UNITS = ["mon", "kg", "piece", "litre", "dozen"];

export default function NewRequestPage() {
  const t = useTranslations("rfq");
  const current = useSaved(session);

  if (current === undefined) return null;
  if (!current) return <NeedLogin message={t("form.needLogin")} />;
  return <RequestForm />;
}

function RequestForm() {
  const t = useTranslations();
  const tf = useTranslations("rfq.form");
  const locale = useLocale();
  const router = useRouter();
  const authApi = useAuthApi();
  const errorText = useErrorText();

  const [v, setV] = useState({ title: "", category_id: "", qty: "", unit: "mon", district_id: "", needed_by: "", max_price: "", note: "" });
  const [categories, setCategories] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/categories").then((d) => setCategories(d.categories)).catch(() => {});
    api("/api/districts").then((d) => setDistricts(d.districts)).catch(() => {});
  }, []);

  const set = (key) => (e) => setV((old) => ({ ...old, [key]: e.target.value }));

  async function send(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const d = await authApi("/api/requests", {
        method: "POST",
        body: {
          ...v,
          qty: Number(v.qty),
          district_id: v.district_id || null,
          needed_by: v.needed_by || null,
          max_price: v.max_price ? Number(v.max_price) : null,
          note: v.note || null,
        },
      });
      router.push(`/requests/${d.request.id}`);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  const sortedDistricts = [...districts].sort((a, b) => localName(a, locale).localeCompare(localName(b, locale), locale));
  const unitLabel = t(`units.${v.unit}`);

  return (
    <form onSubmit={send} className="space-y-4">
      <BackLink href="/requests">{t("rfq.title")}</BackLink>
      <h1 className="text-2xl font-bold">📢 {t("rfq.post")}</h1>

      <section className={card}>
        <label className="block">
          {tf("what")}
          <input required minLength={2} maxLength={150} value={v.title} onChange={set("title")} placeholder={tf("whatPlaceholder")} className={field} />
        </label>
        <label className="block">
          {tf("category")}
          <select required aria-label={tf("category")} value={v.category_id} onChange={set("category_id")} className={field}>
            <option value="" />
            {categories.map((c) => (
              <optgroup key={c.id} label={localName(c, locale)}>
                {(c.children.length ? c.children : [c]).map((k) => (
                  <option key={k.id} value={k.id}>
                    {localName(k, locale)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      </section>

      <section className={card}>
        <p>{tf("howMuch")}</p>
        {/* Unit: big buttons */}
        <div className="flex flex-wrap gap-2" role="group" aria-label={tf("unit")}>
          {UNITS.map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => setV((old) => ({ ...old, unit: u }))}
              className={`min-w-16 flex-1 rounded-xl border-2 py-2.5 text-lg font-semibold ${v.unit === u ? "border-brand bg-brand text-white" : "border-stone-200 bg-white"}`}
            >
              {t(`units.${u}`)}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-3">
          <input
            required
            type="number"
            inputMode="decimal"
            min="0.01"
            step={v.unit === "piece" || v.unit === "dozen" ? "1" : "0.01"}
            value={v.qty}
            onChange={set("qty")}
            aria-label={tf("howMuch")}
            className={`${field} mt-0 text-2xl font-bold`}
          />
          <span className="shrink-0 text-xl font-semibold">{unitLabel}</span>
        </label>
      </section>

      <section className={card}>
        <label className="block">
          {tf("district")}
          <select aria-label={tf("district")} value={v.district_id} onChange={set("district_id")} className={field}>
            <option value="">{tf("anyDistrict")}</option>
            {sortedDistricts.map((d) => (
              <option key={d.id} value={d.id}>
                {localName(d, locale)}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          {tf("date")}
          <input type="date" value={v.needed_by} onChange={set("needed_by")} className={field} />
        </label>
        <label className="block">
          {tf("maxPrice", { unit: unitLabel })}
          <input type="number" inputMode="decimal" min="1" step="0.01" value={v.max_price} onChange={set("max_price")} className={field} />
        </label>
        <label className="block">
          {tf("note")}
          <textarea maxLength={500} rows={2} value={v.note} onChange={set("note")} className={field} />
        </label>
      </section>

      <ErrorText>{error}</ErrorText>
      <button disabled={busy} className={primaryButton}>
        📢 {tf("send")}
      </button>
    </form>
  );
}
