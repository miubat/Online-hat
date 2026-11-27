"use client";
// Bottom menu like a phone app: Home, Search, Bargain, Cart, Me
// Red numbers: items in the cart, and bargains waiting for my answer.
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { cart, session, useSaved } from "@/lib/store";
import { api } from "@/lib/api";
import { formatNumber } from "@/lib/format";

const ITEMS = [
  { href: "/", key: "home", icon: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/products", key: "search", icon: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4.3-4.3" },
  { href: "/dordam", key: "dordam", emoji: "🤝" },
  { href: "/cart", key: "cart", icon: "M3 4h2l2.4 11h11.2L21 7H6.2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z" },
  { href: "/account", key: "account", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0" },
];

// How many bargains wait for my answer (as buyer, and as seller if I have a shop)
async function countMyTurn(current) {
  const sides = current.user.role === "seller" ? ["buyer", "seller"] : ["buyer"];
  const lists = await Promise.all(sides.map((s) => api(`/api/offers?as=${s}`, { token: current.token }).catch(() => ({ offers: [] }))));
  return lists.reduce((n, l) => n + l.offers.filter((o) => o.my_turn).length, 0);
}

export default function BottomNav() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const path = usePathname();
  const items = useSaved(cart) || [];
  const current = useSaved(session);
  const [myTurn, setMyTurn] = useState(0);

  // Check again on every page change (cheap, and keeps the number fresh)
  useEffect(() => {
    if (!current || current.user.role === "admin") return;
    let alive = true;
    countMyTurn(current).then((n) => alive && setMyTurn(n));
    return () => {
      alive = false;
    };
  }, [current, path]);

  const isActive = (href) => (href === "/" ? path === "/" : path.startsWith(href));
  const badge = { cart: items.length, dordam: current ? myTurn : 0 };

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 lg:hidden border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-2xl">
        {ITEMS.map((item) => (
          <li key={item.href} className="flex-1">
            <Link
              href={item.href}
              className={`relative flex flex-col items-center gap-0.5 py-2 text-sm ${isActive(item.href) ? "font-semibold text-brand" : "text-stone-500"}`}
            >
              {item.emoji ? (
                <span className="text-2xl leading-6" aria-hidden="true">
                  {item.emoji}
                </span>
              ) : (
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={item.icon} />
                </svg>
              )}
              {t(item.key)}
              {badge[item.key] > 0 && (
                <span className="absolute top-1 left-1/2 ml-2 rounded-full bg-red-600 px-1.5 text-xs text-white">
                  {formatNumber(badge[item.key], locale)}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
