"use client";
// Every /admin page: admins only, with a menu on top (FR-05, FR-23)
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { session, useSaved } from "@/lib/store";
import NeedLogin from "@/components/NeedLogin";

const MENU = ["verifications", "users", "sellers", "categories", "districts", "featured"];

export default function AdminLayout({ children }) {
  const t = useTranslations("admin");
  const path = usePathname();
  const current = useSaved(session);

  if (current === undefined) return null; // not loaded yet
  if (!current) return <NeedLogin message={t("needLogin")} />;
  if (current.user.role !== "admin") return <p className="pt-8 text-center text-lg text-stone-600">🔒 {t("notAdmin")}</p>;

  return (
    <div className="space-y-4">
      <Link href="/admin" className="text-2xl font-bold">
        🛠️ {t("title")}
      </Link>
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {MENU.map((key) => {
          const href = `/admin/${key}`;
          return (
            <Link
              key={key}
              href={href}
              className={`shrink-0 rounded-full px-4 py-2 font-semibold ${path.startsWith(href) ? "bg-brand text-white" : "bg-white text-stone-600 shadow-sm"}`}
            >
              {t(`menu.${key}`)}
            </Link>
          );
        })}
      </nav>
      {children}
    </div>
  );
}
