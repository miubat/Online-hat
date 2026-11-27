"use client";
// "Please log in" box with a button that comes back to this page after login
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

export default function NeedLogin({ message }) {
  const t = useTranslations("login");
  const path = usePathname();

  return (
    <div className="space-y-4 pt-8 text-center">
      <p className="text-5xl">🔒</p>
      <p className="text-lg text-stone-600">{message}</p>
      <Link href={`/login?next=${encodeURIComponent(path)}`} className="inline-block rounded-xl bg-brand px-8 py-3 text-lg font-semibold text-white">
        {t("title")}
      </Link>
    </div>
  );
}
