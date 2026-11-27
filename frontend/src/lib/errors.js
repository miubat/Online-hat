"use client";
// Turns an API error code (e.g. "WRONG_OTP") into a friendly message in the chosen language.
// Numbers sent with the error (e.g. { min_price: 100 }) fill in the message.
import { useTranslations } from "next-intl";

export function useErrorText() {
  const t = useTranslations("errors");
  return (err) => {
    const code = err?.code || err?.message;
    if (!code || !t.has(code)) return t("default");
    try {
      return t(code, err.data || {});
    } catch {
      return t("default");
    }
  };
}
