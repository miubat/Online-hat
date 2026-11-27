"use client";
// Send NID for the Verified badge (FR-05). The NID photo is private: only admins see it.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import { shrinkPhoto } from "@/lib/image";
import SellerGate from "@/components/seller/SellerGate";
import { BackLink, ErrorText, field, card, primaryButton } from "@/components/seller/ui";

export default function VerificationPage() {
  return (
    <SellerGate>
      <Verification />
    </SellerGate>
  );
}

function Verification() {
  const t = useTranslations("seller");
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [shop, setShop] = useState(undefined);
  const [latest, setLatest] = useState(null);
  const [nid, setNid] = useState("");
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    authApi("/api/seller/shop")
      .then((d) => setShop(d.shop))
      .catch(() => setShop(null));
    authApi("/api/seller/verification").then((d) => setLatest(d.verification)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, []);

  async function send(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("nid_number", nid);
      if (photo) form.append("nid_photo", await shrinkPhoto(photo));
      const d = await authApi("/api/seller/verification", { method: "POST", form });
      setLatest(d.verification);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  if (shop === undefined) return null;

  const status = shop?.verified ? "approved" : latest?.status === "pending" ? "pending" : latest?.status === "rejected" ? "rejected" : "none";
  const canSend = shop && (status === "none" || status === "rejected");

  return (
    <div className="space-y-4">
      <BackLink href="/seller">{t("title")}</BackLink>
      <h1 className="text-2xl font-bold">{t("nid.title")}</h1>

      {!shop && (
        <Link href="/seller" className="block rounded-2xl bg-amber-100 p-4 text-amber-800">
          {t("nid.shopFirst")} →
        </Link>
      )}
      {shop && <p className="rounded-2xl bg-stone-100 p-4">{t(`verify.${status}`, { note: latest?.note || "" })}</p>}

      {canSend && (
        <form onSubmit={send} className={card}>
          <p className="text-stone-600">🔒 {t("nid.hint")}</p>
          <label className="block">
            {t("nid.number")}
            <input required inputMode="numeric" value={nid} onChange={(e) => setNid(e.target.value.replace(/[^\d ]/g, ""))} className={field} dir="ltr" />
          </label>
          <label className="block">
            {t("nid.photo")}
            <input required type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0] || null)} className={`${field} text-base`} />
          </label>
          <ErrorText>{error}</ErrorText>
          <button disabled={busy} className={primaryButton}>
            {t("nid.send")}
          </button>
        </form>
      )}
    </div>
  );
}
