"use client";
// One order: items, money, address, tracking (FR-19), cancel while new, review after delivery (FR-21)
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { session, useSaved } from "@/lib/store";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import { formatPrice, formatNumber, formatDate } from "@/lib/format";
import NeedLogin from "@/components/NeedLogin";
import StatusBadge from "@/components/StatusBadge";
import ReviewForm from "@/components/ReviewForm";

export default function OrderPage() {
  const t = useTranslations("orders");
  const current = useSaved(session);

  if (current === undefined) return null; // not loaded yet
  if (!current) return <NeedLogin message={t("needLogin")} />;
  return <OrderDetails />;
}

function OrderDetails() {
  const t = useTranslations();
  const locale = useLocale();
  const { id } = useParams();
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    authApi(`/api/orders/${id}`)
      .then((d) => setOrder(d.order))
      .catch((err) => setError(errorText(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load when the id changes
  }, [id]);

  async function cancel() {
    if (!window.confirm(t("orders.cancelConfirm"))) return;
    setBusy(true);
    setError("");
    try {
      const d = await authApi(`/api/orders/${id}/cancel`, { method: "POST", body: {} });
      setOrder(d.order);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  // After a review is sent, mark that item as reviewed
  const markReviewed = (productId) =>
    setOrder((o) => ({ ...o, items: o.items.map((i) => (i.product_id === productId ? { ...i, reviewed: true } : i)) }));

  if (!order) {
    return error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">{error}</p> : <p className="text-stone-500">{t("common.loading")}</p>;
  }

  const unit = (u) => t(`units.${u}`);
  const box = "space-y-2 rounded-2xl bg-white p-4 shadow-sm";

  return (
    <div className="space-y-4">
      <Link href="/orders" className="text-brand">
        ← {t("orders.title")}
      </Link>

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("orders.order", { id: order.id })}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="text-stone-500">
        🏪 <Link href={`/${order.shop.slug}`}>{order.shop.name}</Link> · {formatDate(order.created_at, locale)}
      </p>

      {order.tracking && (
        <section className="rounded-2xl bg-indigo-50 p-4">
          <h2 className="font-bold text-indigo-900">🚚 {t("orders.tracking")}</h2>
          <p className="text-lg text-indigo-900">{t("orders.courier", order.tracking)}</p>
        </section>
      )}

      {order.cancel && (
        <section className="rounded-2xl bg-stone-100 p-4 text-stone-700">
          <p>{t("orders.cancelledBy", { by: t(`orders.by.${order.cancel.by}`) })}</p>
          {order.cancel.reason && <p>{t("orders.reason", { reason: order.cancel.reason })}</p>}
        </section>
      )}

      <section className={box}>
        <h2 className="font-bold">{t("orders.items")}</h2>
        {order.items.map((i) => (
          <div key={i.product_id} className="space-y-2 border-t border-stone-100 pt-2">
            <p className="flex justify-between gap-2">
              <Link href={`/products/${i.product_id}`} className="font-semibold">
                {i.title}
              </Link>
              <span>{formatPrice(i.line_total, locale)}</span>
            </p>
            <p className="text-sm text-stone-500">
              {formatNumber(i.qty, locale)} {unit(i.unit)} × {formatPrice(i.price, locale)}
            </p>
            {order.status === "delivered" &&
              (i.reviewed ? (
                <p className="text-sm text-brand">{t("orders.reviewed")}</p>
              ) : (
                <ReviewForm orderId={order.id} productId={i.product_id} onDone={() => markReviewed(i.product_id)} />
              ))}
          </div>
        ))}
        <p className="flex justify-between border-t border-stone-100 pt-2">
          <span>{t("checkout.itemsTotal")}</span>
          <span>{formatPrice(order.subtotal, locale)}</span>
        </p>
        <p className="flex justify-between">
          <span>{t("checkout.delivery")}</span>
          <span>{formatPrice(order.delivery_fee, locale)}</span>
        </p>
        <p className="flex justify-between text-lg font-bold">
          <span>{t("orders.total")}</span>
          <span className="text-brand">{formatPrice(order.total, locale)}</span>
        </p>
        <p className="text-sm text-stone-500">
          💵 {t("checkout.cod")} · {order.payment_status === "paid" ? t("orders.paid") : t("orders.unpaid")}
        </p>
      </section>

      <section className={box}>
        <h2 className="font-bold">{t("orders.address")}</h2>
        <p>
          {order.address.name} · {order.address.phone}
        </p>
        <p className="text-stone-600">
          {order.address.details}
          {order.address.upazila ? `, ${order.address.upazila}` : ""}, {locale === "en" ? order.address.district_en : order.address.district_bn}
        </p>
      </section>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">{error}</p>}

      {order.status === "pending" && (
        <button onClick={cancel} disabled={busy} className="w-full rounded-xl border border-red-200 bg-white py-3 text-lg text-red-700 disabled:opacity-60">
          {t("orders.cancel")}
        </button>
      )}
    </div>
  );
}
