"use client";
// Wraps every seller page: needs login, and the seller role.
// A buyer can become a seller here in one tap (FR-03).
import { useState } from "react";
import { useTranslations } from "next-intl";
import { session, useSaved } from "@/lib/store";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import NeedLogin from "@/components/NeedLogin";

export default function SellerGate({ children }) {
  const t = useTranslations("seller");
  const current = useSaved(session);
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [error, setError] = useState("");

  if (current === undefined) return null; // not loaded yet
  if (!current) return <NeedLogin message={t("needLogin")} />;
  if (current.user.role === "seller") return children;

  async function becomeSeller() {
    try {
      const d = await authApi("/api/auth/role", { method: "PUT", body: { role: "seller" } });
      session.set({ token: d.token, user: d.user });
    } catch (err) {
      setError(errorText(err));
    }
  }

  return (
    <div className="space-y-4 pt-8 text-center">
      <p className="text-5xl">🌾</p>
      <p className="text-lg text-stone-600">{t("notSeller")}</p>
      {current.user.role === "buyer" && (
        <button onClick={becomeSeller} className="rounded-xl bg-brand px-8 py-3 text-lg font-semibold text-white">
          {t("becomeSeller")}
        </button>
      )}
      {error && <p className="text-red-700">{error}</p>}
    </div>
  );
}
