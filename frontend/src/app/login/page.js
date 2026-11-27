"use client";
// Login with phone + OTP (FR-01), then choose buyer or seller the first time (FR-03).
// 3 steps on one screen: phone -> code -> role (only for new users)
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { api } from "@/lib/api";
import { session } from "@/lib/store";
import { useErrorText } from "@/lib/errors";

const input = "w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-xl tracking-wide";
const button = "w-full rounded-xl bg-brand py-3 text-lg font-semibold text-white disabled:opacity-60";

// useSearchParams needs a Suspense wrapper in Next.js
export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const t = useTranslations("login");
  const errorText = useErrorText();
  const router = useRouter();
  // Only our own pages, never another site (e.g. "//evil.com")
  const asked = useSearchParams().get("next") || "";
  const nextPath = asked.startsWith("/") && !asked.startsWith("//") ? asked : "/account";

  const [step, setStep] = useState("phone"); // phone | code | role
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState(null);
  const [name, setName] = useState("");
  const [token, setToken] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Runs an API call with a busy state and a friendly error
  async function run(fn) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const sendCode = (e) =>
    run(async () => {
      e.preventDefault();
      const data = await api("/api/auth/otp/request", { method: "POST", body: { phone } });
      setDevCode(data.devCode || null); // only shown while testing (not in production)
      setStep("code");
    });

  const verify = (e) =>
    run(async () => {
      e.preventDefault();
      const data = await api("/api/auth/otp/verify", { method: "POST", body: { phone, code } });
      if (data.user.role) {
        session.set({ token: data.token, user: data.user });
        router.replace(nextPath);
      } else {
        setToken(data.token); // new user: choose a role first
        setStep("role");
      }
    });

  const chooseRole = (role) =>
    run(async () => {
      const data = await api("/api/auth/role", { method: "PUT", token, body: { role, name: name.trim() || undefined } });
      session.set({ token: data.token, user: data.user });
      router.replace(role === "seller" ? "/seller" : nextPath);
    });

  return (
    <div className="mx-auto max-w-sm space-y-5 pt-4">
      <div>
        <h1 className="text-2xl font-bold">{step === "role" ? t("chooseRole") : t("title")}</h1>
        {step !== "role" && <p className="text-stone-500">{t("subtitle")}</p>}
      </div>

      {step === "phone" && (
        <form onSubmit={sendCode} className="space-y-3">
          <label className="block">
            {t("phone")}
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t("phonePlaceholder")}
              className={`${input} mt-1`}
            />
          </label>
          <button disabled={busy} className={button}>
            {t("sendCode")}
          </button>
        </form>
      )}

      {step === "code" && (
        <form onSubmit={verify} className="space-y-3">
          <p className="text-stone-600">{t("codeSentTo", { phone })}</p>
          {devCode && <p className="rounded-lg bg-gur-light px-3 py-2 text-gur">{t("devCode", { code: devCode })}</p>}
          <label className="block">
            {t("code")}
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className={`${input} mt-1 text-center text-2xl tracking-[0.5em]`}
            />
          </label>
          <button disabled={busy} className={button}>
            {t("verify")}
          </button>
          <button type="button" onClick={() => setStep("phone")} className="w-full py-2 text-brand">
            {t("changePhone")}
          </button>
        </form>
      )}

      {step === "role" && (
        <div className="space-y-3">
          <label className="block">
            {t("yourName")}
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={`${input} mt-1`} />
          </label>
          {[
            { role: "buyer", title: t("roleBuyer"), hint: t("roleBuyerHint"), icon: "🛒" },
            { role: "seller", title: t("roleSeller"), hint: t("roleSellerHint"), icon: "🌾" },
          ].map((r) => (
            <button
              key={r.role}
              disabled={busy}
              onClick={() => chooseRole(r.role)}
              className="flex w-full items-center gap-4 rounded-2xl border-2 border-stone-200 bg-white p-4 text-left active:border-brand disabled:opacity-60"
            >
              <span className="text-4xl">{r.icon}</span>
              <span>
                <span className="block text-lg font-bold">{r.title}</span>
                <span className="text-stone-500">{r.hint}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">{error}</p>}
    </div>
  );
}
