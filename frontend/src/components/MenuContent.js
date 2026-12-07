"use client";
// Everything in one list (used by the phone drawer and the wide-screen sidebar):
// who I am, shopping, my shop (sellers), admin, help, language, log out
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { api } from "@/lib/api";
import { session, useSaved } from "@/lib/store";
import { localName, formatNumber } from "@/lib/format";
import { categoryLook } from "@/lib/categoryLook";
import LanguageToggle from "./LanguageToggle";
import LogoMark from "./Logo";

const HELPLINE = process.env.NEXT_PUBLIC_HELPLINE || "";

// One menu row: icon + text, big tap area, green when it is the open page
function Item({ href, icon, path, onNavigate, children }) {
  const active = href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={`flex items-center gap-3 rounded-xl px-3 py-3 text-lg ${active ? "bg-brand-light font-semibold text-brand-dark" : "hover:bg-stone-100"}`}
    >
      <span className="w-7 text-center text-xl" aria-hidden="true">
        {icon}
      </span>
      {children}
    </Link>
  );
}

const Heading = ({ children }) => <p className="px-3 pt-4 pb-1 text-sm font-semibold tracking-wide text-stone-400">{children}</p>;

// Categories are loaded once and shared by both menus
let categoriesCache = null;

export default function MenuContent({ onNavigate = () => {} }) {
  const t = useTranslations();
  const locale = useLocale();
  const path = usePathname();
  const router = useRouter();
  const current = useSaved(session);
  const [categories, setCategories] = useState(categoriesCache || []);

  useEffect(() => {
    if (categoriesCache) return;
    api("/api/categories")
      .then((d) => {
        categoriesCache = d.categories;
        setCategories(d.categories);
      })
      .catch(() => {});
  }, []);

  const user = current?.user;
  const role = user?.role;

  function logout() {
    session.set(null);
    onNavigate();
    router.push("/");
  }

  return (
    <nav className="space-y-0.5 p-3" aria-label={t("menu.title")}>
      {/* Who I am */}
      <div className="mb-2 flex items-center gap-3 rounded-2xl bg-brand-light p-3">
        <LogoMark size={44} />
        {current ? (
          <div className="min-w-0">
            <p className="truncate font-bold">{user.name || user.phone}</p>
            <p className="text-sm text-stone-600">{role ? t(`account.role.${role}`) : user.phone}</p>
          </div>
        ) : current === null ? (
          <div className="min-w-0">
            <p className="font-bold">{t("menu.guest")}</p>
            <Link href="/login" onClick={onNavigate} className="text-sm font-semibold text-brand">
              {t("login.title")} →
            </Link>
          </div>
        ) : null}
      </div>

      <Heading>{t("menu.buy")}</Heading>
      <Item path={path} onNavigate={onNavigate} href="/" icon="🏠">
        {t("nav.home")}
      </Item>
      <Item path={path} onNavigate={onNavigate} href="/products" icon="🔍">
        {t("menu.allProducts")}
      </Item>
      <Item path={path} onNavigate={onNavigate} href="/districts" icon="📍">
        {t("menu.districts")}
      </Item>
      <Item path={path} onNavigate={onNavigate} href="/requests" icon="📢">
        {t("rfq.title")}
      </Item>
      <Item path={path} onNavigate={onNavigate} href="/dordam" icon="🤝">
        {t("dordam.title")}
      </Item>
      <Item path={path} onNavigate={onNavigate} href="/cart" icon="🛒">
        {t("nav.cart")}
      </Item>
      {current && (
        <Item path={path} onNavigate={onNavigate} href="/orders" icon="🧾">
          {t("account.myOrders")}
        </Item>
      )}

      {categories.length > 0 && (
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl px-3 py-3 text-lg hover:bg-stone-100">
            <span className="w-7 text-center text-xl" aria-hidden="true">
              🗂️
            </span>
            {t("menu.categories")}
            <span className="ml-auto text-stone-400 group-open:rotate-90">›</span>
          </summary>
          {/* Each category opens to show its sub-categories (Fruits -> Mango, Lychee...) */}
          <div className="ml-10 space-y-0.5 border-l border-stone-200 pl-2">
            {categories.map((c) => (
              <details key={c.id} className="group/cat">
                <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2 hover:bg-stone-100">
                  <span aria-hidden="true">{categoryLook(c.name_en).icon}</span>
                  {localName(c, locale)}
                  <span className="ml-auto text-stone-400 group-open/cat:rotate-90">›</span>
                </summary>
                <div className="ml-4 space-y-0.5 border-l border-stone-200 pl-2">
                  <Link href={`/products?category_id=${c.id}`} onClick={onNavigate} className="block rounded-lg px-3 py-2 font-semibold text-brand hover:bg-stone-100">
                    {t("menu.allIn", { name: localName(c, locale) })}
                  </Link>
                  {c.children.map((k) => (
                    <Link key={k.id} href={`/products?category_id=${k.id}`} onClick={onNavigate} className="block rounded-lg px-3 py-2 hover:bg-stone-100">
                      {localName(k, locale)}
                      {k.product_count > 0 && <span className="ml-1 text-sm text-stone-400">({formatNumber(k.product_count, locale)})</span>}
                    </Link>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </details>
      )}

      {/* Sellers */}
      {role === "seller" && (
        <>
          <Heading>{t("menu.sell")}</Heading>
          <Item path={path} onNavigate={onNavigate} href="/seller" icon="🏪">
            {t("menu.sellerPanel")}
          </Item>
          <Item path={path} onNavigate={onNavigate} href="/seller/products/new" icon="＋">
            {t("menu.addProduct")}
          </Item>
          <Item path={path} onNavigate={onNavigate} href="/seller/products" icon="📦">
            {t("menu.myProducts")}
          </Item>
          <Item path={path} onNavigate={onNavigate} href="/seller/orders" icon="🚚">
            {t("menu.shopOrders")}
          </Item>
          <Item path={path} onNavigate={onNavigate} href="/seller/verification" icon="✅">
            {t("menu.verification")}
          </Item>
        </>
      )}
      {role === "buyer" && (
        <Item path={path} onNavigate={onNavigate} href="/seller" icon="🌾">
          {t("account.becomeSeller")}
        </Item>
      )}
      {role === "admin" && (
        <>
          <Heading>{t("account.role.admin")}</Heading>
          <Item path={path} onNavigate={onNavigate} href="/admin" icon="🛠️">
            {t("admin.title")}
          </Item>
        </>
      )}

      <Heading>{t("menu.more")}</Heading>
      {current && (
        <Item path={path} onNavigate={onNavigate} href="/account" icon="👤">
          {t("account.title")}
        </Item>
      )}
      {HELPLINE && (
        <a href={`tel:${HELPLINE}`} className="flex items-center gap-3 rounded-xl px-3 py-3 text-lg hover:bg-stone-100">
          <span className="w-7 text-center text-xl" aria-hidden="true">
            📞
          </span>
          {t("voice.help")}
          <span className="ml-auto text-sm text-stone-400">{HELPLINE}</span>
        </a>
      )}
      <div className="flex items-center gap-3 px-3 py-3 text-lg">
        <span className="w-7 text-center text-xl" aria-hidden="true">
          🌐
        </span>
        <LanguageToggle label={t("common.language")} className="rounded-full border border-stone-300 px-4 py-1.5" />
      </div>
      {current && (
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-lg text-red-700 hover:bg-red-50">
          <span className="w-7 text-center text-xl" aria-hidden="true">
            ↩
          </span>
          {t("account.logout")}
        </button>
      )}
    </nav>
  );
}
