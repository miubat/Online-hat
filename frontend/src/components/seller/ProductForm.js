"use client";
// Add a product in 3 steps (FR-06): photos -> name and category -> price and stock.
// Editing shows all 3 parts on one page. Retail price + optional wholesale price (FR-07).
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { api } from "@/lib/api";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import { shrinkPhoto } from "@/lib/image";
import { localName } from "@/lib/format";
import { field, card, primaryButton, secondaryButton, ErrorText } from "./ui";

const MAX_PHOTOS = 5;
const RETAIL_UNITS = ["kg", "piece", "litre", "dozen"];
const WHOLESALE_UNITS = ["mon", "kg"];

export default function ProductForm({ product }) {
  const isNew = !product;
  const t = useTranslations();
  const tp = useTranslations("seller.product");
  const locale = useLocale();
  const router = useRouter();
  const authApi = useAuthApi();
  const errorText = useErrorText();

  const [step, setStep] = useState(1); // only used when adding
  const [images, setImages] = useState(product?.images || []); // photos already saved
  const [newPhotos, setNewPhotos] = useState([]); // photos picked now
  const [categories, setCategories] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [v, setV] = useState({
    title: product?.title || "",
    category_id: product?.category.id || "",
    description: product?.description || "",
    retail_price: product?.retail.price ?? "",
    retail_unit: product?.retail.unit || "kg",
    stock: product?.stock ?? "",
    hasWholesale: Boolean(product?.wholesale),
    wholesale_price: product?.wholesale?.price ?? "",
    wholesale_unit: product?.wholesale?.unit || "mon",
    min_wholesale_qty: product?.wholesale?.min_qty ?? "",
    negotiable: product ? product.negotiable : true, // FR-27: bargaining on by default
  });

  // My shop type decides the wholesale part: retail = none, wholesale = always, both = seller's choice
  const [sellType, setSellType] = useState("both");

  useEffect(() => {
    api("/api/categories").then((d) => setCategories(d.categories)).catch(() => {});
    authApi("/api/seller/shop").then((d) => setSellType(d.shop.sell_type)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, []);

  const wholesaleOnly = sellType === "wholesale";
  const wantsWholesale = wholesaleOnly || (sellType === "both" && v.hasWholesale);
  // Wholesale is by weight, so a wholesale seller sells by kg
  const units = wholesaleOnly ? ["kg"] : RETAIL_UNITS;

  // Previews for picked photos (made once per photo list)
  const previews = useMemo(() => newPhotos.map((f) => URL.createObjectURL(f)), [newPhotos]);

  const set = (key) => (e) => setV((old) => ({ ...old, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const photoCount = images.length + newPhotos.length;

  function pickPhotos(e) {
    const files = [...e.target.files].slice(0, MAX_PHOTOS - photoCount);
    setNewPhotos((p) => [...p, ...files]);
    e.target.value = ""; // allow picking the same file again
  }

  // Saved photo: remove on the server right away
  async function removeSaved(imageId) {
    setError("");
    try {
      const d = await authApi(`/api/seller/products/${product.id}/images/${imageId}`, { method: "DELETE" });
      setImages(d.product.images);
    } catch (err) {
      setError(errorText(err));
    }
  }

  // Wizard: check this step before going on
  function nextStep() {
    setError("");
    if (step === 1 && photoCount === 0) return setError(tp("photoNeeded"));
    if (step === 2 && (!v.title.trim() || !v.category_id)) return setError(errorText({ code: !v.title.trim() ? "INVALID_TITLE" : "INVALID_CATEGORY" }));
    setStep(step + 1);
  }

  async function save(e) {
    e.preventDefault();
    if (isNew && step < 3) return nextStep();
    if (photoCount === 0) return setError(tp("photoNeeded"));

    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      for (const key of ["title", "category_id", "description", "retail_price", "retail_unit", "stock"]) form.append(key, v[key]);
      // No wholesale: send an empty price, which removes it
      const wholesale = wantsWholesale && v.retail_unit === "kg";
      form.append("wholesale_price", wholesale ? v.wholesale_price : "");
      if (wholesale) {
        form.append("wholesale_unit", v.wholesale_unit);
        form.append("min_wholesale_qty", v.min_wholesale_qty);
      }
      form.append("negotiable", String(v.negotiable));
      for (const photo of newPhotos) form.append("photos", await shrinkPhoto(photo));

      if (isNew) await authApi("/api/seller/products", { method: "POST", form });
      else await authApi(`/api/seller/products/${product.id}`, { method: "PUT", form });
      router.push("/seller/products");
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  const show = (n) => !isNew || step === n; // which parts are visible
  const unitLabel = (u) => t(`units.${u}`);

  return (
    <form onSubmit={save} className="space-y-4">
      {isNew && <p className="font-semibold text-brand">{tp("step", { n: step })}</p>}

      {show(1) && (
        <section className={card}>
          <h2 className="text-lg font-bold">📷 {tp("step1")}</h2>
          <p className="text-stone-500">{tp("step1Hint")}</p>
          <div className="grid grid-cols-3 gap-2">
            {images.map((img) => (
              <div key={img.id} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- our API photo */}
                <img src={img.url} alt="" className="aspect-square w-full rounded-lg object-cover" />
                <button type="button" onClick={() => removeSaved(img.id)} aria-label={tp("removePhoto")} className="absolute top-1 right-1 h-8 w-8 rounded-full bg-black/60 text-white">
                  ✕
                </button>
              </div>
            ))}
            {previews.map((src, i) => (
              <div key={src} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
                <img src={src} alt="" className="aspect-square w-full rounded-lg object-cover" />
                <button
                  type="button"
                  onClick={() => setNewPhotos((p) => p.filter((_, j) => j !== i))}
                  aria-label={tp("removePhoto")}
                  className="absolute top-1 right-1 h-8 w-8 rounded-full bg-black/60 text-white"
                >
                  ✕
                </button>
              </div>
            ))}
            {photoCount < MAX_PHOTOS && (
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-stone-300 text-stone-500">
                <span className="text-3xl">＋</span>
                <span className="text-sm">{tp("addPhotos")}</span>
                <input type="file" accept="image/*" multiple onChange={pickPhotos} className="hidden" />
              </label>
            )}
          </div>
        </section>
      )}

      {show(2) && (
        <section className={card}>
          <h2 className="text-lg font-bold">📝 {tp("step2")}</h2>
          <label className="block">
            {tp("title")}
            <input required maxLength={150} value={v.title} onChange={set("title")} placeholder={tp("titlePlaceholder")} className={field} />
          </label>
          <label className="block">
            {tp("category")}
            <select aria-label={tp("category")} required value={v.category_id} onChange={set("category_id")} className={field}>
              <option value="">{tp("chooseCategory")}</option>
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
          <label className="block">
            {tp("description")}
            <textarea maxLength={2000} rows={3} value={v.description} onChange={set("description")} className={field} />
          </label>
        </section>
      )}

      {show(3) && (
        <section className={card}>
          <h2 className="text-lg font-bold">৳ {tp("step3")}</h2>
          <div className="grid grid-cols-2 gap-3">
            <label>
              {tp("retailPrice")}
              <input required type="number" min="0.01" step="0.01" inputMode="decimal" value={v.retail_price} onChange={set("retail_price")} className={field} />
            </label>
            <label>
              {tp("unit")}
              <select aria-label={tp("unit")} value={v.retail_unit} onChange={set("retail_unit")} className={field}>
                {units.map((u) => (
                  <option key={u} value={u}>
                    {unitLabel(u)}
                  </option>
                ))}
              </select>
            </label>
            <label className="col-span-2">
              {tp("stock")} ({unitLabel(v.retail_unit)})
              <input required type="number" min="0" step="0.01" inputMode="decimal" value={v.stock} onChange={set("stock")} className={field} />
            </label>
          </div>

          <label className="flex items-center gap-3 rounded-xl bg-gur-light p-3 text-gur">
            <input type="checkbox" checked={v.negotiable} onChange={set("negotiable")} className="h-6 w-6 accent-gur" />
            <span>
              <span className="block font-semibold">🤝 {tp("negotiable")}</span>
              <span className="text-sm">{tp("negotiableHint")}</span>
            </span>
          </label>

          {/* Wholesale (per mon/kg) only for products sold by kg.
              Retail sellers: hidden. Wholesale sellers: always on. Both: a tick box. */}
          {sellType === "both" && v.retail_unit === "kg" && (
            <label className="flex items-center gap-3 rounded-xl bg-gur-light p-3 text-gur">
              <input type="checkbox" checked={v.hasWholesale} onChange={set("hasWholesale")} className="h-6 w-6 accent-gur" />
              <span className="font-semibold">{tp("wholesale")}</span>
            </label>
          )}
          {wholesaleOnly && <p className="rounded-xl bg-gur-light p-3 font-semibold text-gur">🚚 {tp("wholesaleOnly")}</p>}
          {wantsWholesale && v.retail_unit === "kg" && (
            <div className="grid grid-cols-2 gap-3">
              <label>
                {tp("wholesalePrice")}
                <input required type="number" min="0.01" step="0.01" inputMode="decimal" value={v.wholesale_price} onChange={set("wholesale_price")} className={field} />
              </label>
              <label>
                {tp("wholesaleUnit")}
                <select aria-label={tp("wholesaleUnit")} value={v.wholesale_unit} onChange={set("wholesale_unit")} className={field}>
                  {WHOLESALE_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {unitLabel(u)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="col-span-2">
                {tp("minQty")} ({unitLabel(v.wholesale_unit)})
                <input required type="number" min="0.01" step="0.01" inputMode="decimal" value={v.min_wholesale_qty} onChange={set("min_wholesale_qty")} className={field} />
              </label>
            </div>
          )}
        </section>
      )}

      <ErrorText>{error}</ErrorText>

      <div className="flex gap-2">
        {isNew && step > 1 && (
          <button type="button" onClick={() => setStep(step - 1)} className={secondaryButton}>
            {tp("back")}
          </button>
        )}
        <button disabled={busy} className={primaryButton}>
          {busy ? tp("saving") : isNew && step < 3 ? tp("next") : isNew ? tp("publish") : t("seller.shop.save")}
        </button>
      </div>
    </form>
  );
}
