// Top bar, two rows (big and simple, NFR-10):
//   ☰ menu (phone) · logo · 🔊 listen · 📞 help · language
//   search box with 🎤 voice search
import Link from "next/link";
import { useTranslations } from "next-intl";
import LanguageToggle from "./LanguageToggle";
import LogoMark from "./Logo";
import SideMenu from "./SideMenu";
import ListenButton from "./ListenButton";
import VoiceSearchButton from "./VoiceSearchButton";

// FR-30: Kheto helpline (set NEXT_PUBLIC_HELPLINE; the button hides without it)
const HELPLINE = process.env.NEXT_PUBLIC_HELPLINE || "";

export default function Header() {
  const t = useTranslations();
  const voice = {
    listen: t("voice.listen"),
    stop: t("voice.stop"),
    noVoice: t("voice.noVoice"),
    speak: t("voice.speak"),
    listening: t("voice.listening"),
  };

  return (
    <header className="sticky top-0 z-20 bg-brand text-white shadow">
      <div className="mx-auto max-w-2xl space-y-2 px-4 py-2.5 lg:max-w-6xl">
        <div className="flex items-center gap-2">
          <SideMenu />
          <Link href="/" className="mr-auto flex items-center gap-2 text-2xl leading-none font-bold">
            <LogoMark size={36} />
            {t("app.name")}
          </Link>
          <ListenButton labels={voice} />
          {HELPLINE && (
            <a
              href={`tel:${HELPLINE}`}
              aria-label={`${t("voice.help")}: ${t("voice.helpCall")}`}
              className="flex h-10 shrink-0 items-center gap-1 rounded-full bg-white/20 px-3 font-semibold"
            >
              📞 {t("voice.help")}
            </a>
          )}
          <LanguageToggle label={t("common.language")} />
        </div>
        {/* Plain form: search works even before JavaScript loads (slow 3G) */}
        <form action="/products" className="relative">
          <input
            type="search"
            name="q"
            placeholder={t("home.searchPlaceholder")}
            aria-label={t("nav.search")}
            className="w-full rounded-full bg-white py-2.5 pr-12 pl-4 text-base text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-gur focus:outline-none"
          />
          <VoiceSearchButton labels={voice} />
        </form>
      </div>
    </header>
  );
}
