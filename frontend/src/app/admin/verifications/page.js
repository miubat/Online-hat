"use client";
// NID checks (FR-05): look at the NID photo, approve (Verified badge) or reject with a reason
import { useEffect, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";
import { session } from "@/lib/store";
import { formatDate } from "@/lib/format";
import { ErrorText, field } from "@/components/seller/ui";

const TABS = ["pending", "approved", "rejected"];

export default function VerificationsPage() {
  const t = useTranslations("admin");
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [tab, setTab] = useState("pending");
  const [list, setList] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    authApi(`/api/admin/verifications?status=${tab}`)
      .then((d) => setList(d.verifications))
      .catch((err) => setError(errorText(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload when the tab changes
  }, [tab]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {TABS.map((s) => (
          <button
            key={s}
            onClick={() => {
              setList(null);
              setTab(s);
            }}
            className={`rounded-full px-4 py-2 font-semibold ${tab === s ? "bg-stone-800 text-white" : "bg-white shadow-sm"}`}
          >
            {t(`nid.tabs.${s}`)}
          </button>
        ))}
      </div>
      <ErrorText>{error}</ErrorText>
      {list?.length === 0 && <p className="text-stone-500">{t("empty")}</p>}
      {list?.map((v) => (
        <NidCard key={v.id} v={v} onDone={() => setList((l) => l.filter((x) => x.id !== v.id))} />
      ))}
    </div>
  );
}

function NidCard({ v, onDone }) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [photoUrl, setPhotoUrl] = useState(null);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // The NID photo is private, so fetch it with the admin token and show it from memory
  async function showPhoto() {
    try {
      const res = await fetch(v.nid_photo_url, { headers: { Authorization: `Bearer ${session.get()?.token}` } });
      if (!res.ok) throw Object.assign(new Error(), { code: res.status === 401 ? "UNAUTHORIZED" : "default" });
      setPhotoUrl(URL.createObjectURL(await res.blob()));
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function decide(action, body = {}) {
    if (action === "approve" && !window.confirm(t("nid.approveConfirm", { shop: v.shop_name }))) return;
    setBusy(true);
    setError("");
    try {
      await authApi(`/api/admin/verifications/${v.id}/${action}`, { method: "POST", body });
      onDone();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <article className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
      <p className="text-lg font-bold">{v.shop_name}</p>
      <p className="text-stone-600">
        {v.seller_name || "—"} ·{" "}
        <a href={`tel:${v.phone}`} className="text-brand">
          {v.phone}
        </a>
      </p>
      <p>
        {t("nid.number")}: <span className="font-mono text-lg">{v.nid_number}</span>
      </p>
      <p className="text-sm text-stone-400">{formatDate(v.created_at, locale)}</p>
      {v.note && <p className="text-stone-500">{t("nid.note", { note: v.note })}</p>}

      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- private photo loaded into memory
        <img src={photoUrl} alt="NID" className="w-full rounded-xl border" />
      ) : (
        <button onClick={showPhoto} className="rounded-lg bg-stone-100 px-4 py-2 font-semibold">
          🪪 {t("nid.showPhoto")}
        </button>
      )}

      {v.status === "pending" && !rejecting && (
        <div className="flex gap-2 pt-1">
          <button disabled={busy} onClick={() => decide("approve")} className="flex-1 rounded-xl bg-brand py-3 font-semibold text-white disabled:opacity-60">
            ✓ {t("nid.approve")}
          </button>
          <button onClick={() => setRejecting(true)} className="flex-1 rounded-xl border border-red-200 py-3 text-red-700">
            {t("nid.reject")}
          </button>
        </div>
      )}
      {rejecting && (
        <div className="space-y-2">
          <label className="block">
            {t("nid.rejectReason")}
            <input value={note} onChange={(e) => setNote(e.target.value)} className={field} />
          </label>
          <button disabled={busy} onClick={() => decide("reject", { note })} className="w-full rounded-xl bg-red-700 py-3 font-semibold text-white disabled:opacity-60">
            {t("nid.sendReject")}
          </button>
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </article>
  );
}
