// Coloured label for an order status
import { useTranslations } from "next-intl";

const COLORS = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-sky-100 text-sky-800",
  shipped: "bg-indigo-100 text-indigo-800",
  delivered: "bg-brand-light text-brand-dark",
  cancelled: "bg-stone-200 text-stone-600",
};

export default function StatusBadge({ status }) {
  const t = useTranslations("status");
  return <span className={`rounded-full px-3 py-1 text-sm font-semibold ${COLORS[status]}`}>{t(status)}</span>;
}
