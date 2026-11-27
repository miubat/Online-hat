"use client";
// Checkout (FR-15/16): delivery address + summary + Cash on Delivery.
// The server makes one order per shop and takes the prices from the database.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { api } from "@/lib/api";
import { useAuthApi } from "@/lib/useAuthApi";
import { cart, session, lastAddress, useSaved } from "@/lib/store";
import { groupByShop, money, toOrderItem, KG_PER_UNIT } from "@/lib/cart";
import { formatPrice, localName } from "@/lib/format";
import { useErrorText } from "@/lib/errors";
import NeedLogin from "@/components/NeedLogin";

export default function CheckoutPage() {
  const t = useTranslations();
  const current = useSaved(session);
  const items = useSaved(cart);

  if (current === undefined || items === undefined) return null; // not loaded yet
  if (!current) return <NeedLogin message={t("checkout.title")} />;
  if (!items.length) {
    return (
      <p className="pt-8 text-center text-lg">
        {t("cart.empty")} ·{" "}
        <Link href="/products" className="text-brand">
          {t("cart.startShopping")}
        </Link>
      </p>
    );
  }

  return <CheckoutForm user={current.user} items={items} />;
}

// Shown only after the session and cart are loaded, so it can read saved values directly
function CheckoutForm({ user, items }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const authApi = useAuthApi();
  const errorText = useErrorText();

  // Fill in the last used address, or the user's own name and phone
  const [address, setAddress] = useState(
    () => lastAddress.get() || { name: user.name || "", phone: user.phone, district_id: "", upazila: "", details: "" }
  );
  const [districts, setDistricts] = useState([]);
  const [fee, setFee] = useState(null); // per shop, for the chosen district
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Load districts and, if a district is already chosen, its delivery fee
  useEffect(() => {
    api("/api/districts").then((d) => setDistricts(d.districts)).catch(() => {});
    if (address.district_id) loadFee(address.district_id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only once, when the page opens
  }, []);

  function loadFee(districtId) {
    setFee(null);
    if (!districtId) return;
    api(`/api/districts/${districtId}/delivery-fee`)
      .then((d) => setFee(d.fee))
      .catch(() => {});
  }

  const update = (field) => (e) => {
    setAddress((a) => ({ ...a, [field]: e.target.value }));
    if (field === "district_id") loadFee(e.target.value);
  };

  const groups = groupByShop(items);
  const itemsTotal = money(groups.reduce((sum, g) => sum + g.subtotal, 0));
  const deliveryTotal = fee === null ? null : money(fee * groups.length);

  async function placeOrder(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await authApi("/api/orders", {
        method: "POST",
        body: {
          items: items.map(toOrderItem), // retail, wholesale or an agreed bargain
          address: { ...address, district_id: Number(address.district_id) },
          payment_method: "cod",
        },
      });
      lastAddress.set(address);
      cart.set([]);
      router.push("/orders?placed=1");
    } catch (err) {
      // Say which product has the problem, e.g. "Patali Gur: Not enough stock"
      const item = items.find(
        (i) => (err.data?.offer_id && i.offer_id === err.data.offer_id) || (!i.offer_id && i.product_id === err.data?.product_id)
      );
      setError(item ? t("checkout.itemProblem", { title: item.title, error: errorText(err) }) : errorText(err));
      // Out of stock: lower the cart to what is left (stock is in kg for wholesale), so the buyer can try again
      if (item && !item.offer_id && err.code === "OUT_OF_STOCK" && err.data.available > 0) {
        const max = item.kind === "wholesale" ? Math.floor(err.data.available / KG_PER_UNIT[item.unit]) : err.data.available;
        cart.set(cart.get().map((i) => (i === item ? { ...i, maxQty: max, qty: Math.min(i.qty, max) } : i)));
      }
      setBusy(false);
    }
  }

  const field = "mt-1 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-lg";
  const sortedDistricts = [...districts].sort((a, b) => localName(a, locale).localeCompare(localName(b, locale), locale));

  return (
    <form onSubmit={placeOrder} className="space-y-4">
      <h1 className="text-2xl font-bold">{t("checkout.title")}</h1>

      <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="font-bold">{t("checkout.address")}</h2>
        <label className="block">
          {t("checkout.name")}
          <input required value={address.name} onChange={update("name")} autoComplete="name" className={field} />
        </label>
        <label className="block">
          {t("checkout.phone")}
          <input required type="tel" inputMode="tel" value={address.phone} onChange={update("phone")} autoComplete="tel" className={field} />
        </label>
        <label className="block">
          {t("checkout.district")}
          <select aria-label={t("checkout.district")} required value={address.district_id} onChange={update("district_id")} className={field}>
            <option value="">{t("checkout.chooseDistrict")}</option>
            {sortedDistricts.map((d) => (
              <option key={d.id} value={d.id}>
                {localName(d, locale)}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          {t("checkout.upazila")}
          <input value={address.upazila} onChange={update("upazila")} className={field} />
        </label>
        <label className="block">
          {t("checkout.details")}
          <textarea required minLength={5} rows={2} value={address.details} onChange={update("details")} autoComplete="street-address" className={field} />
        </label>
      </section>

      <section className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="font-bold">{t("checkout.summary")}</h2>
        {groups.map((g) => (
          <p key={g.shop.slug} className="flex justify-between text-stone-600">
            <span>🏪 {g.shop.name}</span>
            <span>{formatPrice(g.subtotal, locale)}</span>
          </p>
        ))}
        <p className="flex justify-between border-t border-stone-100 pt-2">
          <span>{t("checkout.itemsTotal")}</span>
          <span>{formatPrice(itemsTotal, locale)}</span>
        </p>
        <p className="flex justify-between">
          <span>
            {t("checkout.delivery")}
            {groups.length > 1 && <span className="block text-sm text-stone-500">{t("checkout.deliveryPerShop")}</span>}
          </span>
          <span>{deliveryTotal === null ? "—" : formatPrice(deliveryTotal, locale)}</span>
        </p>
        <p className="flex justify-between border-t border-stone-100 pt-2 text-xl font-bold">
          <span>{t("checkout.total")}</span>
          <span className="text-brand">{formatPrice(money(itemsTotal + (deliveryTotal || 0)), locale)}</span>
        </p>
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="font-bold">{t("checkout.payment")}</h2>
        <p className="mt-1 flex items-center gap-2">
          <span className="text-xl">💵</span> {t("checkout.cod")}
        </p>
      </section>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">{error}</p>}

      <button disabled={busy} className="w-full rounded-xl bg-brand py-4 text-xl font-bold text-white disabled:opacity-60">
        {busy ? t("checkout.placing") : t("checkout.place")}
      </button>
    </form>
  );
}
