// Numbers, prices and names in the chosen language (Bangla digits for "bn")

const numberFormat = (locale) => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-US", { maximumFractionDigits: 2 });

export const formatNumber = (n, locale) => numberFormat(locale).format(n);
export const formatPrice = (n, locale) => `৳${formatNumber(n, locale)}`;

// Pick name_bn or name_en from an object like a district or category
export const localName = (obj, locale) => (locale === "en" ? obj.name_en : obj.name_bn) || obj.name_en || obj.name_bn;

export const formatDate = (iso, locale) =>
  new Date(iso).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
