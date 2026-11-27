// Small shared pieces for seller forms (big inputs for farmers, NFR-03)
import Link from "next/link";

export const field = "mt-1 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-lg";
export const card = "space-y-3 rounded-2xl bg-white p-4 shadow-sm";
export const primaryButton = "w-full rounded-xl bg-brand py-3.5 text-lg font-semibold text-white disabled:opacity-60";
export const secondaryButton = "w-full rounded-xl border border-stone-300 bg-white py-3 text-lg";

export function ErrorText({ children }) {
  if (!children) return null;
  return <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">{children}</p>;
}

export function BackLink({ href, children }) {
  return (
    <Link href={href} className="text-brand">
      ← {children}
    </Link>
  );
}
