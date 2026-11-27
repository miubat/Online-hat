"use client";
// Edit one of my products
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import SellerGate from "@/components/seller/SellerGate";
import ProductForm from "@/components/seller/ProductForm";
import { BackLink, ErrorText } from "@/components/seller/ui";

export default function EditProductPage() {
  return (
    <SellerGate>
      <EditProduct />
    </SellerGate>
  );
}

function EditProduct() {
  const t = useTranslations("seller");
  const { id } = useParams();
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    authApi(`/api/seller/products/${id}`)
      .then((d) => setProduct(d.product))
      .catch((err) => setError(errorText(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load when the id changes
  }, [id]);

  return (
    <div className="space-y-4">
      <BackLink href="/seller/products">{t("myProducts")}</BackLink>
      <h1 className="text-2xl font-bold">{t("product.edit")}</h1>
      <ErrorText>{error}</ErrorText>
      {product && <ProductForm product={product} />}
    </div>
  );
}
