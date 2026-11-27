"use client";
// Cart (FR-15): grouped by shop. Retail, wholesale (FR-28) and agreed bargains (FR-27).
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { cart, useSaved } from "@/lib/store";
import { stepFor, setQty, removeItem, groupByShop, money, itemKey } from "@/lib/cart";
import { formatPrice, formatNumber } from "@/lib/format";

export default function CartPage() {
  const t = useTranslations();
  const locale = useLocale();
  const items = useSaved(cart);

  if (items === undefined) return null; // not loaded yet

  if (!items.length) {
    return (
      <div className="space-y-4 pt-8 text-center">
        <p className="text-5xl">🛒</p>
        <p className="text-lg text-stone-600">{t("cart.empty")}</p>
        <Link href="/products" className="inline-block rounded-xl bg-brand px-8 py-3 text-lg font-semibold text-white">
          {t("cart.startShopping")}
        </Link>
      </div>
    );
  }

  const groups = groupByShop(items);
  const total = money(groups.reduce((sum, g) => sum + g.subtotal, 0));
  const unit = (u) => t(`units.${u}`);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t("cart.title")}</h1>

      {groups.map((group) => (
        <section key={group.shop.slug} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="font-bold text-stone-600">🏪 {t("cart.fromShop", { shop: group.shop.name })}</h2>

          {group.items.map((item) => {
            const key = itemKey(item);
            const step = stepFor(item.unit);
            const min = item.minQty || step;
            const max = item.maxQty ?? item.stock; // old carts saved "stock"
            return (
              <div key={key} className="flex gap-3 border-t border-stone-100 pt-3">
                {item.image && (
                  // eslint-disable-next-line @next/next/no-img-element -- photos come from our API
                  <img src={item.image} alt="" className="h-20 w-20 shrink-0 rounded-lg object-cover" />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <Link href={`/products/${item.product_id}`} className="line-clamp-2 font-semibold">
                    {item.title}
                  </Link>
                  <p className="flex flex-wrap gap-1 text-stone-500">
                    {formatPrice(item.price, locale)} / {unit(item.unit)}
                    {item.kind === "wholesale" && <span className="rounded bg-gur-light px-1.5 text-sm text-gur">{t("buy.wholesale")}</span>}
                    {item.offer_id && <span className="rounded bg-gur-light px-1.5 text-sm text-gur">{t("cart.agreedPrice")}</span>}
                  </p>
                  <div className="flex items-center gap-2">
                    {item.offer_id ? (
                      // Agreed bargain: the quantity is part of the deal
                      <span className="font-bold">
                        {formatNumber(item.qty, locale)} {unit(item.unit)}
                      </span>
                    ) : (
                      <>
                        <button
                          onClick={() => setQty(key, Math.max(min, money(item.qty - step)))}
                          disabled={item.qty - step < min}
                          className="h-11 w-11 rounded-full bg-stone-100 text-xl disabled:opacity-40"
                          aria-label="-"
                        >
                          −
                        </button>
                        <span className="min-w-16 text-center font-bold">
                          {formatNumber(item.qty, locale)} {unit(item.unit)}
                        </span>
                        <button
                          onClick={() => setQty(key, Math.min(max, money(item.qty + step)))}
                          disabled={item.qty + step > max}
                          className="h-11 w-11 rounded-full bg-stone-100 text-xl disabled:opacity-40"
                          aria-label="+"
                        >
                          +
                        </button>
                      </>
                    )}
                    <button onClick={() => removeItem(key)} className="ml-auto text-red-700">
                      {t("cart.remove")}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          <p className="flex justify-between border-t border-stone-100 pt-3">
            <span>{t("cart.subtotal")}</span>
            <span className="font-bold">{formatPrice(group.subtotal, locale)}</span>
          </p>
        </section>
      ))}

      <div className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
        <p className="flex justify-between text-lg">
          <span>{t("cart.subtotal")}</span>
          <span className="font-bold">{formatPrice(total, locale)}</span>
        </p>
        <p className="text-sm text-stone-500">{t("cart.deliveryNote")}</p>
        <Link href="/checkout" className="block rounded-xl bg-brand py-3.5 text-center text-lg font-semibold text-white">
          {t("cart.checkout")} →
        </Link>
      </div>
    </div>
  );
}
