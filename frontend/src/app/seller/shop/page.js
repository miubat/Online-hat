"use client";
// Edit my shop details (FR-04)
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import SellerGate from "@/components/seller/SellerGate";
import ShopForm from "@/components/seller/ShopForm";
import { BackLink, ErrorText } from "@/components/seller/ui";

export default function EditShopPage() {
  return (
    <SellerGate>
      <EditShop />
    </SellerGate>
  );
}

function EditShop() {
  const t = useTranslations("seller");
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [shop, setShop] = useState(undefined);
  const [error, setError] = useState("");

  useEffect(() => {
    authApi("/api/seller/shop")
      .then((d) => setShop(d.shop))
      .catch((err) => (err.status === 404 ? setShop(null) : setError(errorText(err))));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, []);

  return (
    <div className="space-y-4">
      <BackLink href="/seller">{t("title")}</BackLink>
      <h1 className="text-2xl font-bold">{t("editShop")}</h1>
      <ErrorText>{error}</ErrorText>
      {/* key: start the form again with fresh values once the shop has loaded */}
      {shop !== undefined && <ShopForm key={shop?.id || "new"} shop={shop} onSaved={setShop} />}
    </div>
  );
}
