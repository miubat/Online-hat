"use client";
// Create or edit my shop (FR-04): name, district, upazila, story, photo, shop link
import { useEffect, useMemo, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { api } from "@/lib/api";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import { shrinkPhoto } from "@/lib/image";
import { localName } from "@/lib/format";
import { field, primaryButton, ErrorText } from "./ui";

export default function ShopForm({ shop, onSaved }) {
  const t = useTranslations("seller.shop");
  const locale = useLocale();
  const authApi = useAuthApi();
  const errorText = useErrorText();

  const [values, setValues] = useState({
    shop_name: shop?.shop_name || "",
    district_id: shop?.district_id || "",
    upazila: shop?.upazila || "",
    bio: shop?.bio || "",
    slug: shop?.slug || "",
  });
  const [photo, setPhoto] = useState(null); // new photo file, if picked
  const [districts, setDistricts] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api("/api/districts").then((d) => setDistricts(d.districts)).catch(() => {});
  }, []);

  const update = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setSaved(false);
  };

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      // Multipart form, so the photo can go with the text
      const form = new FormData();
      for (const [key, value] of Object.entries(values)) {
        if (key === "slug" && !value.trim()) continue; // empty link: server makes one from the name
        form.append(key, value);
      }
      if (photo) form.append("photo", await shrinkPhoto(photo));

      const d = await authApi("/api/seller/shop", { method: "PUT", form });
      setPhoto(null);
      setSaved(true);
      onSaved?.(d.shop);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const sortedDistricts = [...districts].sort((a, b) => localName(a, locale).localeCompare(localName(b, locale), locale));
  // Preview of a newly picked photo (made once per photo, not on every key press)
  const picked = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  const preview = picked || shop?.photo;

  return (
    <form onSubmit={save} className="space-y-3">
      <label className="block">
        {t("name")}
        <input required maxLength={100} value={values.shop_name} onChange={update("shop_name")} placeholder={t("namePlaceholder")} className={field} />
      </label>
      <label className="block">
        {t("district")}
        <select aria-label={t("district")} required value={values.district_id} onChange={update("district_id")} className={field}>
          <option value="" />
          {sortedDistricts.map((d) => (
            <option key={d.id} value={d.id}>
              {localName(d, locale)}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        {t("upazila")}
        <input maxLength={50} value={values.upazila} onChange={update("upazila")} className={field} />
      </label>
      <label className="block">
        {t("bio")}
        <textarea maxLength={500} rows={3} value={values.bio} onChange={update("bio")} placeholder={t("bioPlaceholder")} className={field} />
      </label>

      <div>
        {t("photo")}
        <label className="mt-1 flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-stone-300 bg-white p-3">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- local preview or our API photo
            <img src={preview} alt="" className="h-16 w-16 rounded-lg object-cover" />
          ) : (
            <span className="text-3xl">📷</span>
          )}
          <span className="text-brand">{t("photo")}</span>
          <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0] || null)} className="hidden" />
        </label>
      </div>

      <label className="block">
        {t("slug")}
        <input
          value={values.slug}
          onChange={update("slug")}
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          autoCapitalize="none"
          className={`${field} font-mono`}
          dir="ltr"
        />
        <span className="text-sm text-stone-500">{t("slugHint")}</span>
      </label>

      <ErrorText>{error}</ErrorText>
      {saved && <p className="text-brand">{t("saved")}</p>}
      <button disabled={busy} className={primaryButton}>
        {t("save")}
      </button>
    </form>
  );
}
