"use client";
// Phone: ☰ button in the header opens the menu from the left.
// (On wide screens the same menu stays open as a sidebar, see layout.js)
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import MenuContent from "./MenuContent";

// true in the browser after the first paint (portals need document.body)
const noop = () => () => {};
const useInBrowser = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

export default function SideMenu() {
  const t = useTranslations("menu");
  const [open, setOpen] = useState(false);
  const inBrowser = useInBrowser();

  // Escape closes it; the page behind doesn't scroll while it is open
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label={t("open")}
        aria-expanded={open}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl hover:bg-white/20 lg:hidden"
      >
        ☰
      </button>

      {/* Put the menu on top of the whole page (not inside the header), so it covers the bottom menu too */}
      {inBrowser &&
        createPortal(
          <>
            {/* Dark cover: tap to close */}
            <div
              onClick={() => setOpen(false)}
              className={`fixed inset-0 z-40 bg-black/40 transition-opacity lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
              aria-hidden="true"
            />

            {/* The menu panel */}
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t("title")}
              className={`fixed inset-y-0 left-0 z-50 w-80 max-w-[85vw] overflow-y-auto bg-white text-stone-900 shadow-xl transition-[transform,visibility] duration-200 lg:hidden ${
                open ? "visible translate-x-0" : "invisible -translate-x-full" // hidden for screen readers after sliding out
              }`}
            >
              <div className="flex justify-end p-2">
                <button
                  onClick={() => setOpen(false)}
                  aria-label={t("close")}
                  className="h-10 w-10 rounded-full text-2xl hover:bg-stone-100"
                >
                  ✕
                </button>
              </div>
              {/* Only render links while open, so the hidden menu isn't read by screen readers or tests */}
              {open && <MenuContent onNavigate={() => setOpen(false)} />}
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
