"use client";
// Turns an API error code (e.g. "WRONG_OTP") into a friendly message in the chosen language
import { useTranslations } from "next-intl";

export function useErrorText() {
  const t = useTranslations("errors");
  return (err) => {
    const code = err?.code || err?.message;
    return code && t.has(code) ? t(code) : t("default");
  };
}
