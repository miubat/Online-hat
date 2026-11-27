"use client";
// Switches Bangla <-> English. The choice is saved in a cookie for 1 year.
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";

export default function LanguageToggle({ label, className = "rounded-full border border-white/60 px-3 py-1.5 text-sm" }) {
  const router = useRouter();
  const locale = useLocale();

  function toggle() {
    const next = locale === "bn" ? "en" : "bn";
    document.cookie = `locale=${next}; path=/; max-age=31536000; samesite=lax`;
    router.refresh(); // reload server text in the new language
  }

  return (
    <button onClick={toggle} className={`shrink-0 font-medium ${className}`}>
      {label}
    </button>
  );
}
