"use client";
// Add a product in 3 steps (FR-06)
import { useTranslations } from "next-intl";
import SellerGate from "@/components/seller/SellerGate";
import ProductForm from "@/components/seller/ProductForm";
import { BackLink } from "@/components/seller/ui";

export default function NewProductPage() {
  const t = useTranslations("seller");
  return (
    <SellerGate>
      <div className="space-y-4">
        <BackLink href="/seller/products">{t("myProducts")}</BackLink>
        <h1 className="text-2xl font-bold">{t("addProduct")}</h1>
        <ProductForm product={null} />
      </div>
    </SellerGate>
  );
}
