"use client";
// My orders (FR-15), newest first
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { session, useSaved } from "@/lib/store";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import { formatPrice, formatDate } from "@/lib/format";
import NeedLogin from "@/components/NeedLogin";
import StatusBadge from "@/components/StatusBadge";

export default function OrdersPage() {
  const t = useTranslations("orders");
  const current = useSaved(session);

  if (current === undefined) return null; // not loaded yet
  if (!current) return <NeedLogin message={t("needLogin")} />;

  // useSearchParams needs a Suspense wrapper in Next.js
  return (
    <Suspense>
      <OrderList />
    </Suspense>
  );
}

function OrderList() {
  const t = useTranslations();
  const locale = useLocale();
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const justPlaced = useSearchParams().get("placed");
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    authApi("/api/orders")
      .then((d) => setOrders(d.orders))
      .catch((err) => setError(errorText(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t("orders.title")}</h1>
      {justPlaced && <p className="rounded-xl bg-brand-light p-4 font-semibold text-brand-dark">✓ {t("orders.placed")}</p>}
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">{error}</p>}
      {orders === null && !error && <p className="text-stone-500">{t("common.loading")}</p>}
      {orders?.length === 0 && <p className="pt-6 text-center text-stone-500">{t("orders.empty")}</p>}

      {orders?.map((o) => (
        <Link key={o.id} href={`/orders/${o.id}`} className="block space-y-1 rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-bold">{t("orders.order", { id: o.id })}</span>
            <StatusBadge status={o.status} />
          </div>
          <p className="text-stone-600">🏪 {o.shop.name}</p>
          <p className="line-clamp-1 text-sm text-stone-500">{o.items.map((i) => i.title).join(", ")}</p>
          <p className="flex justify-between">
            <span className="text-sm text-stone-400">{formatDate(o.created_at, locale)}</span>
            <span className="font-bold text-brand">{formatPrice(o.total, locale)}</span>
          </p>
        </Link>
      ))}
    </div>
  );
}
