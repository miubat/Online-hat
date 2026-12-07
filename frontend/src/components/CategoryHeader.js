// Top of the products page when a category is chosen:
// big name + icon, then chips to switch between "All Fruits", Mango, Lychee...
// Other filters (district, price) stay as they are.
import Link from "next/link";
import { localName, formatNumber } from "@/lib/format";
import { categoryLook } from "@/lib/categoryLook";

// Finds the chosen category and its top category (Mango -> Fruits)
export function findCategory(categories, id) {
  for (const top of categories) {
    if (String(top.id) === String(id)) return { top, chosen: top };
    const kid = top.children.find((k) => String(k.id) === String(id));
    if (kid) return { top, chosen: kid };
  }
  return null;
}

export default function CategoryHeader({ top, chosen, query, locale, t }) {
  // Same search, other category, back to page 1
  const linkTo = (id) => {
    const q = new URLSearchParams(query);
    q.set("category_id", id);
    q.delete("page");
    return `/products?${q}`;
  };
  const chip = (active) =>
    `shrink-0 rounded-full px-3 py-2 font-semibold shadow-sm ${active ? "bg-brand text-white" : "bg-white"}`;

  return (
    <div className="space-y-3">
      <h1 className="flex items-center gap-2 text-2xl font-bold">
        <span className={`flex h-11 w-11 items-center justify-center rounded-full ${categoryLook(chosen.name_en).bg}`} aria-hidden="true">
          {categoryLook(chosen.name_en).icon}
        </span>
        {localName(chosen, locale)}
      </h1>

      {top.children.length > 0 && (
        <nav aria-label={t("menu.categories")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <Link href={linkTo(top.id)} className={chip(chosen.id === top.id)}>
            {t("menu.allIn", { name: localName(top, locale) })}
          </Link>
          {top.children.map((k) => (
            <Link key={k.id} href={linkTo(k.id)} className={chip(chosen.id === k.id)}>
              {localName(k, locale)}
              <span className="ml-1 text-sm opacity-70">({formatNumber(k.product_count, locale)})</span>
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
