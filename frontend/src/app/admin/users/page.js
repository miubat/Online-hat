"use client";
// Users (FR-23): search by phone or name, filter by role, suspend with a reason or unsuspend
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import { formatDate } from "@/lib/format";
import { ErrorText, field } from "@/components/seller/ui";

const ROLES = ["", "buyer", "seller", "admin"];

export default function UsersPage() {
  const t = useTranslations();
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [filters, setFilters] = useState({ q: "", role: "", suspended: false, page: 1 });
  const [typed, setTyped] = useState("");
  const [users, setUsers] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const q = new URLSearchParams({ page: filters.page });
    if (filters.q) q.set("q", filters.q);
    if (filters.role) q.set("role", filters.role);
    if (filters.suspended) q.set("suspended", "true");
    authApi(`/api/admin/users?${q}`)
      .then((d) => setUsers(d.users))
      .catch((err) => setError(errorText(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload when filters change
  }, [filters]);

  const change = (patch) => setFilters((f) => ({ ...f, page: 1, ...patch }));
  const replace = (user) => setUsers((list) => list.map((u) => (u.id === user.id ? { ...u, ...user } : u)));

  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          change({ q: typed.trim() });
        }}
        className="flex gap-2"
      >
        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t("admin.searchPlaceholder")} className={`${field} mt-0`} />
        <button className="rounded-xl bg-brand px-4 font-semibold text-white">{t("admin.search")}</button>
      </form>
      <div className="flex flex-wrap items-center gap-2">
        {ROLES.map((r) => (
          <button
            key={r || "all"}
            onClick={() => change({ role: r })}
            className={`rounded-full px-3 py-1.5 ${filters.role === r ? "bg-stone-800 text-white" : "bg-white shadow-sm"}`}
          >
            {r ? t(`account.role.${r}`) : t("admin.all")}
          </button>
        ))}
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={filters.suspended} onChange={(e) => change({ suspended: e.target.checked })} className="h-5 w-5" />
          {t("admin.users.onlySuspended")}
        </label>
      </div>

      <ErrorText>{error}</ErrorText>
      {users?.length === 0 && <p className="text-stone-500">{t("admin.empty")}</p>}
      {users?.map((u) => (
        <UserCard key={u.id} user={u} onChange={replace} />
      ))}

      <div className="flex justify-between">
        {filters.page > 1 ? (
          <button onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))} className="text-brand">
            {t("admin.prevPage")}
          </button>
        ) : (
          <span />
        )}
        {users?.length === 20 && (
          <button onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))} className="text-brand">
            {t("admin.nextPage")}
          </button>
        )}
      </div>
    </div>
  );
}

function UserCard({ user, onChange }) {
  const t = useTranslations();
  const locale = useLocale();
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  async function suspend() {
    setError("");
    try {
      await authApi(`/api/admin/users/${user.id}/suspend`, { method: "POST", body: { reason } });
      onChange({ id: user.id, suspended: { reason } });
      setAsking(false);
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function unsuspend() {
    setError("");
    try {
      await authApi(`/api/admin/users/${user.id}/unsuspend`, { method: "POST", body: {} });
      onChange({ id: user.id, suspended: null });
    } catch (err) {
      setError(errorText(err));
    }
  }

  return (
    <article className={`space-y-1 rounded-2xl p-4 shadow-sm ${user.suspended ? "bg-red-50" : "bg-white"}`}>
      <p className="flex justify-between gap-2">
        <span className="font-bold">{user.name || "—"}</span>
        <span className="text-sm text-stone-500">{user.role ? t(`account.role.${user.role}`) : "—"}</span>
      </p>
      <p className="font-mono" dir="ltr">
        {user.phone}
      </p>
      {user.shop && (
        <Link href={`/${user.shop.slug}`} className="block text-brand">
          🏪 {user.shop.name}
        </Link>
      )}
      <p className="text-sm text-stone-400">{t("admin.users.joined", { date: formatDate(user.created_at, locale) })}</p>
      {user.suspended && (
        <p className="font-semibold text-red-700">
          ⛔ {t("admin.users.suspended")}: {user.suspended.reason}
        </p>
      )}

      {user.role !== "admin" &&
        (user.suspended ? (
          <button onClick={unsuspend} className="mt-1 rounded-lg bg-white px-4 py-2 font-semibold shadow-sm">
            {t("admin.users.unsuspend")}
          </button>
        ) : asking ? (
          <div className="space-y-2 pt-1">
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("admin.users.suspendReason")} className={field} />
            <div className="flex gap-2">
              <button onClick={suspend} className="flex-1 rounded-lg bg-red-700 py-2 font-semibold text-white">
                {t("admin.users.sendSuspend")}
              </button>
              <button onClick={() => setAsking(false)} className="flex-1 rounded-lg bg-stone-100 py-2">
                {t("common.cancel")}
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => setAsking(true)} className="mt-1 rounded-lg border border-red-200 px-4 py-2 text-red-700">
            {t("admin.users.suspend")}
          </button>
        ))}
      <ErrorText>{error}</ErrorText>
    </article>
  );
}
