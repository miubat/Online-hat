import { Hind_Siliguri } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import MenuContent from "@/components/MenuContent";
import "./globals.css";

// Clear Bangla + English font
const font = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bangla",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function generateMetadata() {
  const t = await getTranslations("app");
  return {
    metadataBase: new URL(SITE_URL), // makes share-preview image links absolute
    title: { default: `${t("name")} | ${t("tagline")}`, template: `%s | ${t("name")}` },
    description: t("description"),
    icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", sizes: "192x192" }], apple: "/apple-touch-icon.png" },
    // Share preview for pages without their own photo (product pages use the product photo)
    openGraph: { siteName: t("name"), images: [{ url: "/og.png", width: 1200, height: 630 }] },
  };
}

export const viewport = { themeColor: "#15803d" };

export default async function RootLayout({ children }) {
  const locale = await getLocale();

  return (
    <html lang={locale} className={font.variable}>
      <body className="min-h-dvh antialiased">
        <NextIntlClientProvider>
          <Header />
          <div className="mx-auto flex max-w-6xl">
            {/* Wide screens: the menu stays open on the left (phones use ☰ instead) */}
            <aside className="sticky top-28 hidden h-[calc(100dvh-7rem)] w-72 shrink-0 overflow-y-auto border-r border-stone-200 lg:block">
              <MenuContent />
            </aside>
            {/* bottom padding leaves room for the bottom menu on phones */}
            <main className="mx-auto w-full max-w-2xl min-w-0 px-4 pt-4 pb-28 lg:pb-10">{children}</main>
          </div>
          <BottomNav />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
