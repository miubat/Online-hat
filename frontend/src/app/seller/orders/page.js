"use client";
// My shop's orders (FR-19): tabs by status; confirm -> ship (courier + tracking) -> delivered; or cancel
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import { formatPrice, formatNumber, formatDate } from "@/lib/format";
import SellerGate from "@/components/seller/SellerGate";
import StatusBadge from "@/components/StatusBadge";
import { BackLink, ErrorText, field } from "@/components/seller/ui";

const TABS = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

export default function SellerOrdersPage() {
  return (
    <SellerGate>
      <SellerOrders />
    </SellerGate>
  );
}

function SellerOrders() {
  const t = useTranslations("seller");
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [tab, setTab] = useState("pending");
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    authApi(`/api/seller/orders?status=${tab}`)
      .then((d) => setOrders(d.orders))
      .catch((err) => setError(errorText(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload when the tab changes
  }, [tab]);

  function chooseTab(next) {
    setOrders(null);
    setError("");
    setTab(next);
  }

  // After an action the order moves to another tab, so take it out of this list
  const moved = (id) => setOrders((list) => list.filter((o) => o.id !== id));

  return (
    <div className="space-y-4">
      <BackLink href="/seller">{t("title")}</BackLink>
      <h1 className="text-2xl font-bold">{t("orders")}</h1>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {TABS.map((s) => (
          <button
            key={s}
            onClick={() => chooseTab(s)}
            className={`shrink-0 rounded-full px-4 py-2 font-semibold ${tab === s ? "bg-brand text-white" : "bg-white text-stone-600 shadow-sm"}`}
          >
            {t(`orders.tabs.${s}`)}
          </button>
        ))}
      </div>

      <ErrorText>{error}</ErrorText>
      {orders?.length === 0 && <p className="pt-6 text-center text-stone-500">{t("orders.empty")}</p>}
      {orders?.map((o) => (
        <OrderCard key={o.id} order={o} onMoved={() => moved(o.id)} />
      ))}
    </div>
  );
}

function OrderCard({ order, onMoved }) {
  const t = useTranslations();
  const ts = useTranslations("seller.orders");
  const locale = useLocale();
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [form, setForm] = useState(null); // null | "ship" | "cancel"
  const [courier, setCourier] = useState("");
  const [tracking, setTracking] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function act(action, body = {}) {
    setBusy(true);
    setError("");
    try {
      await authApi(`/api/seller/orders/${order.id}/${action}`, { method: "POST", body });
      onMoved();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  const a = order.address;
  const small = "flex-1 rounded-xl py-3 font-semibold disabled:opacity-60";

  return (
    <article className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="font-bold">{t("orders.order", { id: order.id })}</span>
        <StatusBadge status={order.status} />
      </div>

      <ul className="space-y-1">
        {order.items.map((i) => (
          <li key={i.product_id} className="flex justify-between gap-2">
            <span>
              {i.title} × {formatNumber(i.qty, locale)} {t(`units.${i.unit}`)}
            </span>
            <span>{formatPrice(i.line_total, locale)}</span>
          </li>
        ))}
      </ul>
      <p className="flex justify-between border-t border-stone-100 pt-2 font-bold">
        <span>{t("orders.total")} (💵 COD)</span>
        <span className="text-brand">{formatPrice(order.total, locale)}</span>
      </p>

      <div className="rounded-xl bg-stone-50 p-3">
        <p className="text-sm text-stone-500">{ts("buyer")}</p>
        <p className="font-semibold">
          {a.name} ·{" "}
          <a href={`tel:${a.phone}`} className="text-brand">
            📞 {a.phone}
          </a>
        </p>
        <p className="text-stone-600">
          {a.details}
          {a.upazila ? `, ${a.upazila}` : ""}, {locale === "en" ? a.district_en : a.district_bn}
        </p>
        <p className="text-sm text-stone-400">{formatDate(order.created_at, locale)}</p>
      </div>

      {order.tracking && <p>🚚 {t("orders.courier", order.tracking)}</p>}
      {order.cancel?.reason && <p className="text-stone-500">{t("orders.reason", { reason: order.cancel.reason })}</p>}

      {form === "ship" && (
        <div className="space-y-2">
          <label className="block">
            {ts("courier")}
            <input value={courier} onChange={(e) => setCourier(e.target.value)} placeholder={ts("courierPlaceholder")} className={field} />
          </label>
          <label className="block">
            {ts("tracking")}
            <input value={tracking} onChange={(e) => setTracking(e.target.value)} className={field} dir="ltr" />
          </label>
          <button disabled={busy} onClick={() => act("ship", { courier, tracking_number: tracking })} className={`${small} w-full bg-brand text-white`}>
            {ts("ship")}
          </button>
        </div>
      )}

      {form === "cancel" && (
        <div className="space-y-2">
          <label className="block">
            {ts("cancelReason")}
            <input value={reason} onChange={(e) => setReason(e.target.value)} className={field} />
          </label>
          <button disabled={busy} onClick={() => act("cancel", { reason })} className={`${small} w-full bg-red-700 text-white`}>
            {ts("sendCancel")}
          </button>
        </div>
      )}

      <ErrorText>{error}</ErrorText>

      {/* Next step for this order */}
      {form === null && (
        <div className="flex gap-2">
          {order.status === "pending" && (
            <button disabled={busy} onClick={() => act("confirm")} className={`${small} bg-brand text-white`}>
              {ts("confirm")}
            </button>
          )}
          {order.status === "confirmed" && (
            <button onClick={() => setForm("ship")} className={`${small} bg-brand text-white`}>
              🚚 {ts("ship")}
            </button>
          )}
          {order.status === "shipped" && (
            <button disabled={busy} onClick={() => act("deliver")} className={`${small} bg-brand text-white`}>
              ✓ {ts("deliver")}
            </button>
          )}
          {(order.status === "pending" || order.status === "confirmed") && (
            <button onClick={() => setForm("cancel")} className={`${small} border border-red-200 text-red-700`}>
              {ts("cancel")}
            </button>
          )}
        </div>
      )}
      {form !== null && (
        <button onClick={() => setForm(null)} className="w-full py-1 text-stone-500">
          {t("common.cancel")}
        </button>
      )}

      {order.status === "delivered" && (
        <Link href={`/products/${order.items[0].product_id}`} className="block text-sm text-brand">
          {t("product.reviews")} →
        </Link>
      )}
    </article>
  );
}
