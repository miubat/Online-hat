import { Hind_Siliguri } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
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
          {/* bottom padding leaves room for the bottom menu */}
          <main className="mx-auto max-w-2xl px-4 pt-4 pb-28">{children}</main>
          <BottomNav />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
