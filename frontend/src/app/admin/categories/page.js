"use client";
// Categories (FR-23): two levels. Add, rename, delete (only when nothing uses it)
import { useEffect, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { api } from "@/lib/api";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import { formatNumber } from "@/lib/format";
import { ErrorText, field, card } from "@/components/seller/ui";

export default function CategoriesPage() {
  const t = useTranslations("admin");
  const locale = useLocale();
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name_bn: "", name_en: "", parent_id: "" });
  const [editing, setEditing] = useState(null); // { id, name_bn, name_en }
  const [error, setError] = useState("");

  const load = () => api("/api/categories").then((d) => setCategories(d.categories)).catch((err) => setError(errorText(err)));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, []);

  // Runs an admin action, then reloads the list
  async function run(fn) {
    setError("");
    try {
      await fn();
      await load();
    } catch (err) {
      setError(errorText(err));
    }
  }

  const add = (e) => {
    e.preventDefault();
    run(async () => {
      await authApi("/api/admin/categories", {
        method: "POST",
        body: { name_bn: form.name_bn, name_en: form.name_en, parent_id: form.parent_id ? Number(form.parent_id) : null },
      });
      setForm({ name_bn: "", name_en: "", parent_id: form.parent_id });
    });
  };

  const rename = () =>
    run(async () => {
      await authApi(`/api/admin/categories/${editing.id}`, { method: "PUT", body: { name_bn: editing.name_bn, name_en: editing.name_en } });
      setEditing(null);
    });

  const remove = (c) => {
    if (!window.confirm(t("categories.deleteConfirm", { name: c.name_bn }))) return;
    run(() => authApi(`/api/admin/categories/${c.id}`, { method: "DELETE" }));
  };

  // One row: name, product count, edit and delete
  const row = (c, isChild) =>
    editing?.id === c.id ? (
      <div key={c.id} className={`space-y-2 ${isChild ? "pl-6" : ""}`}>
        <input value={editing.name_bn} onChange={(e) => setEditing({ ...editing, name_bn: e.target.value })} className={field} />
        <input value={editing.name_en} onChange={(e) => setEditing({ ...editing, name_en: e.target.value })} className={field} />
        <div className="flex gap-2">
          <button onClick={rename} className="flex-1 rounded-lg bg-brand py-2 font-semibold text-white">
            {t("save")}
          </button>
          <button onClick={() => setEditing(null)} className="flex-1 rounded-lg bg-stone-100 py-2">
            ✕
          </button>
        </div>
      </div>
    ) : (
      <div key={c.id} className={`flex items-center gap-2 py-1.5 ${isChild ? "pl-6" : "font-bold"}`}>
        <span className="flex-1">
          {c.name_bn} <span className="font-normal text-stone-400">/ {c.name_en}</span>
          <span className="ml-1 text-sm font-normal text-stone-400">({formatNumber(c.product_count, locale)})</span>
        </span>
        <button onClick={() => setEditing({ id: c.id, name_bn: c.name_bn, name_en: c.name_en })} className="text-sm text-brand">
          {t("edit")}
        </button>
        <button onClick={() => remove(c)} className="text-sm text-red-700">
          {t("delete")}
        </button>
      </div>
    );

  return (
    <div className="space-y-4">
      <form onSubmit={add} className={card}>
        <h2 className="font-bold">{t("categories.addTitle")}</h2>
        <input required value={form.name_bn} onChange={(e) => setForm({ ...form, name_bn: e.target.value })} placeholder={t("categories.nameBn")} className={field} />
        <input required value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} placeholder={t("categories.nameEn")} className={field} />
        <label className="block">
          {t("categories.parent")}
          <select aria-label={t("categories.parent")} value={form.parent_id} onChange={(e) => setForm({ ...form, parent_id: e.target.value })} className={field}>
            <option value="">{t("categories.top")}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name_bn}
              </option>
            ))}
          </select>
        </label>
        <button className="w-full rounded-xl bg-brand py-3 font-semibold text-white">{t("add")}</button>
      </form>

      <ErrorText>{error}</ErrorText>

      <section className="divide-y divide-stone-100 rounded-2xl bg-white p-4 shadow-sm">
        {categories.map((c) => (
          <div key={c.id} className="py-1">
            {row(c, false)}
            {c.children.map((k) => row(k, true))}
          </div>
        ))}
      </section>
    </div>
  );
}
