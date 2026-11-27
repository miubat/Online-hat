"use client";
// Bottom menu like a phone app: Home, Search, Cart, Me
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { cart, useSaved } from "@/lib/store";
import { formatNumber } from "@/lib/format";

const ITEMS = [
  { href: "/", key: "home", icon: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/products", key: "search", icon: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4.3-4.3" },
  { href: "/cart", key: "cart", icon: "M3 4h2l2.4 11h11.2L21 7H6.2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z" },
  { href: "/account", key: "account", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0" },
];

export default function BottomNav() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const path = usePathname();
  const items = useSaved(cart) || [];

  const isActive = (href) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-2xl">
        {ITEMS.map((item) => (
          <li key={item.href} className="flex-1">
            <Link
              href={item.href}
              className={`relative flex flex-col items-center gap-0.5 py-2 text-sm ${isActive(item.href) ? "text-brand font-semibold" : "text-stone-500"}`}
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={item.icon} />
              </svg>
              {t(item.key)}
              {item.key === "cart" && items.length > 0 && (
                <span className="absolute top-1 left-1/2 ml-2 rounded-full bg-gur px-1.5 text-xs text-white">
                  {formatNumber(items.length, locale)}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
