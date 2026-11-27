"use client";
// Admin home: what needs attention now
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useAuthApi } from "@/lib/useAuthApi";

const ICONS = { verifications: "🪪", users: "👥", sellers: "🏪", categories: "🗂️", districts: "📍", featured: "★" };

export default function AdminHome() {
  const t = useTranslations("admin");
  const authApi = useAuthApi();
  const [pending, setPending] = useState(0);

  useEffect(() => {
    authApi("/api/admin/verifications?status=pending").then((d) => setPending(d.verifications.length)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, []);

  return (
    <div className="space-y-4">
      {pending > 0 && (
        <Link href="/admin/verifications" className="block rounded-2xl bg-gur p-4 text-lg font-bold text-white">
          🔔 {t("pendingNid", { count: pending })} →
        </Link>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Object.entries(ICONS).map(([key, icon]) => (
          <Link key={key} href={`/admin/${key}`} className="rounded-2xl bg-white p-4 text-center shadow-sm">
            <span className="block text-3xl">{icon}</span>
            <span className="font-semibold">{t(`menu.${key}`)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
