"use client";
// My products: all of them (active and hidden), edit, hide or show again
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import { formatPrice, formatNumber } from "@/lib/format";
import SellerGate from "@/components/seller/SellerGate";
import { BackLink, ErrorText } from "@/components/seller/ui";

export default function MyProductsPage() {
  return (
    <SellerGate>
      <MyProducts />
    </SellerGate>
  );
}

function MyProducts() {
  const t = useTranslations();
  const tp = useTranslations("seller.product");
  const locale = useLocale();
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [products, setProducts] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    authApi("/api/seller/products")
      .then((d) => setProducts(d.products))
      .catch((err) => setError(errorText(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, []);

  // Hide (e.g. out of season) or show again
  async function toggle(p) {
    setError("");
    try {
      const d = await authApi(`/api/seller/products/${p.id}`, {
        method: "PUT",
        body: { status: p.status === "active" ? "hidden" : "active" },
      });
      setProducts((list) => list.map((x) => (x.id === p.id ? d.product : x)));
    } catch (err) {
      setError(errorText(err));
    }
  }

  return (
    <div className="space-y-4">
      <BackLink href="/seller">{t("seller.title")}</BackLink>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("seller.myProducts")}</h1>
        <Link href="/seller/products/new" className="rounded-xl bg-brand px-4 py-2 font-semibold text-white">
          ＋ {t("seller.addProduct")}
        </Link>
      </div>
      <ErrorText>{error}</ErrorText>
      {products?.length === 0 && <p className="pt-6 text-center text-stone-500">{tp("empty")}</p>}

      {products?.map((p) => (
        <div key={p.id} className={`flex gap-3 rounded-2xl bg-white p-3 shadow-sm ${p.status === "hidden" ? "opacity-60" : ""}`}>
          {p.images[0] && (
            // eslint-disable-next-line @next/next/no-img-element -- our API photo
            <img src={p.images[0].url} alt="" className="h-20 w-20 shrink-0 rounded-lg object-cover" />
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-semibold">{p.title}</p>
            <p className="text-brand">
              {formatPrice(p.retail.price, locale)} / {t(`units.${p.retail.unit}`)}
            </p>
            <p className="text-sm text-stone-500">
              {t("product.stock", { qty: formatNumber(p.stock, locale), unit: t(`units.${p.retail.unit}`) })} ·{" "}
              {p.status === "active" ? tp("active") : tp("hidden")}
            </p>
            <div className="flex gap-2 pt-1">
              <Link href={`/seller/products/${p.id}`} className="rounded-lg bg-stone-100 px-3 py-1.5 font-semibold">
                {tp("edit")}
              </Link>
              <button onClick={() => toggle(p)} className="rounded-lg bg-stone-100 px-3 py-1.5">
                {p.status === "active" ? tp("hide") : tp("show")}
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
