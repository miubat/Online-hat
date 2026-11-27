// Top bar: logo, search box, language switch
import Link from "next/link";
import { useTranslations } from "next-intl";
import LanguageToggle from "./LanguageToggle";

export default function Header() {
  const t = useTranslations();

  return (
    <header className="sticky top-0 z-20 bg-brand text-white shadow">
      <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-2.5">
        <Link href="/" className="shrink-0 text-2xl font-bold leading-none">
          {t("app.name")}
        </Link>
        {/* Plain form: search works even before JavaScript loads (slow 3G) */}
        <form action="/products" className="min-w-0 flex-1">
          <input
            type="search"
            name="q"
            placeholder={t("home.searchPlaceholder")}
            aria-label={t("nav.search")}
            className="w-full rounded-full bg-white px-4 py-2 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-gur"
          />
        </form>
        <LanguageToggle label={t("common.language")} />
      </div>
    </header>
  );
}
