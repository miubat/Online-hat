"use client";
// Review one product of a delivered order (FR-21): tap 1-5 stars, optional comment
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useAuthApi } from "@/lib/useAuthApi";
import { useErrorText } from "@/lib/errors";

export default function ReviewForm({ orderId, productId, onDone }) {
  const t = useTranslations("orders");
  const authApi = useAuthApi();
  const errorText = useErrorText();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="rounded-lg bg-gur-light px-4 py-2 font-semibold text-gur">
        ★ {t("review")}
      </button>
    );
  }

  async function send(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await authApi(`/api/orders/${orderId}/reviews`, {
        method: "POST",
        body: { product_id: productId, rating, comment: comment.trim() || null },
      });
      onDone();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={send} className="space-y-2 rounded-xl bg-gur-light/50 p-3">
      <p className="text-sm">{t("yourRating")}</p>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            aria-label={`${n}`}
            className={`text-4xl leading-none ${n <= rating ? "text-gur" : "text-stone-300"}`}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={500}
        rows={2}
        placeholder={t("comment")}
        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2"
      />
      {error && <p className="text-red-700">{error}</p>}
      <button disabled={busy || rating === 0} className="w-full rounded-lg bg-brand py-2.5 font-semibold text-white disabled:opacity-50">
        {t("sendReview")}
      </button>
    </form>
  );
}
