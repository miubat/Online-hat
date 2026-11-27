// Picks the language for each request: Bangla by default, English if chosen (NFR-02)
import { getRequestConfig } from "next-intl/server";
import { cookies } from "next/headers";

export const LOCALES = ["bn", "en"];

export default getRequestConfig(async () => {
  const saved = (await cookies()).get("locale")?.value;
  const locale = LOCALES.includes(saved) ? saved : "bn";

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
