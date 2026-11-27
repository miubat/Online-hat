"use client";
// My account: who I am, links to my orders / my shop, log out
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { session, useSaved } from "@/lib/store";

export default function AccountPage() {
  const t = useTranslations();
  const router = useRouter();
  const current = useSaved(session);

  if (current === undefined) return null; // not loaded yet

  if (!current) {
    return (
      <div className="space-y-4 pt-6 text-center">
        <p className="text-5xl">👤</p>
        <Link href="/login" className="inline-block rounded-xl bg-brand px-8 py-3 text-lg font-semibold text-white">
          {t("login.title")}
        </Link>
      </div>
    );
  }

  const { user } = current;
  const link = "flex items-center justify-between rounded-xl bg-white p-4 text-lg shadow-sm";

  function logout() {
    session.set(null);
    router.replace("/");
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h1 className="text-xl font-bold">{user.name || user.phone}</h1>
        <p className="text-stone-500">
          {user.phone} · {user.role ? t(`account.role.${user.role}`) : "—"}
        </p>
      </section>

      <Link href="/orders" className={link}>
        {t("account.myOrders")} <span>→</span>
      </Link>
      <Link href="/dordam" className={link}>
        🤝 {t("dordam.title")} <span>→</span>
      </Link>
      <Link href="/requests" className={link}>
        📢 {t("rfq.title")} <span>→</span>
      </Link>
      {user.role === "seller" && (
        <Link href="/seller" className={link}>
          {t("account.myShop")} <span>→</span>
        </Link>
      )}
      {user.role === "admin" && (
        <Link href="/admin" className={link}>
          🛠️ {t("admin.title")} <span>→</span>
        </Link>
      )}
      {user.role === "buyer" && (
        <Link href="/seller" className={link}>
          🌾 {t("account.becomeSeller")} <span>→</span>
        </Link>
      )}

      <button onClick={logout} className="w-full rounded-xl border border-red-200 bg-white py-3 text-lg text-red-700">
        {t("account.logout")}
      </button>
    </div>
  );
}
