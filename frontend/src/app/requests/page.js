"use client";
// Wanted board (FR-17): open needs for everyone; "My needs" for the logged-in buyer
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { api } from "@/lib/api";
import { session, useSaved } from "@/lib/store";
import { useErrorText } from "@/lib/errors";
import RequestCard from "@/components/RequestCard";

export default function RequestsPage() {
  const t = useTranslations("rfq");
  const current = useSaved(session);
  const errorText = useErrorText();
  const [tab, setTab] = useState("all"); // all | mine
  const [requests, setRequests] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (current === undefined) return; // wait until we know if someone is logged in
    const path = tab === "mine" ? "/api/requests?mine=true" : "/api/requests";
    api(path, { token: current?.token })
      .then((d) => setRequests(d.requests))
      .catch((err) => setError(errorText(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload when the tab or login changes
  }, [tab, current]);

  function chooseTab(next) {
    setRequests(null);
    setTab(next);
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">📢 {t("title")}</h1>
        <p className="text-stone-600">{t("subtitle")}</p>
      </div>

      <Link href="/requests/new" className="block rounded-2xl bg-gur p-4 text-center text-lg font-bold text-white">
        ＋ {t("post")}
      </Link>

      {current && (
        <div className="grid grid-cols-2 gap-2">
          {["all", "mine"].map((k) => (
            <button
              key={k}
              onClick={() => chooseTab(k)}
              className={`rounded-xl py-2.5 font-semibold ${tab === k ? "bg-stone-800 text-white" : "bg-white shadow-sm"}`}
            >
              {t(k)}
            </button>
          ))}
        </div>
      )}

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">{error}</p>}
      {requests?.length === 0 && <p className="pt-6 text-center text-stone-500">{t("empty")}</p>}
      {requests?.map((r) => (
        <RequestCard key={r.id} request={r} />
      ))}
    </div>
  );
}
