"use client";
// Wraps every seller page: needs login, and the seller role.
// Not a seller yet? Show the full invitation (why sell on Kheto, 3 easy steps).
// A buyer becomes a seller in one tap (FR-03).
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { session, useSaved } from "@/lib/store";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import SellerPitch from "@/components/SellerPitch";

export default function SellerGate({ children }) {
  const t = useTranslations();
  const path = usePathname();
  const current = useSaved(session);
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (current === undefined) return null; // not loaded yet
  if (current?.user.role === "seller") return children;

  async function becomeSeller() {
    setBusy(true);
    try {
      const d = await authApi("/api/auth/role", { method: "PUT", body: { role: "seller" } });
      session.set({ token: d.token, user: d.user });
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  const bigButton = "block w-full rounded-2xl bg-gur py-4 text-center text-lg font-bold text-white shadow-md disabled:opacity-60";

  // Not logged in: log in (or sign up) and come back here
  if (!current) {
    return (
      <SellerPitch
        full
        action={
          <div className="space-y-2">
            <Link href={`/login?next=${encodeURIComponent(path)}`} className={bigButton}>
              {t("pitch.cta")} →
            </Link>
            <Link href={`/login?next=${encodeURIComponent(path)}`} className="block text-center font-semibold text-amber-900">
              {t("pitch.already")}
            </Link>
          </div>
        }
      />
    );
  }

  // Logged in as a buyer: one tap to open a shop
  if (current.user.role === "buyer") {
    return (
      <SellerPitch
        full
        action={
          <>
            <button onClick={becomeSeller} disabled={busy} className={bigButton}>
              🌾 {t("seller.becomeSeller")} →
            </button>
            {error && <p className="mt-2 text-red-700">{error}</p>}
          </>
        }
      />
    );
  }

  // Admins and others
  return <p className="pt-8 text-center text-lg text-stone-600">🌾 {t("seller.notSeller")}</p>;
}
