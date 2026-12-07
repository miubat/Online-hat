"use client";
// FR-13: district filter you can type into. 64 districts are too many to scroll.
// Type "raj" or "রাজ" -> list shrinks -> tap one. The chosen id goes in a hidden form field.
import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { localName } from "@/lib/format";

export default function DistrictPicker({ districts, name = "district_id", defaultId = "", className = "" }) {
  const t = useTranslations();
  const locale = useLocale();
  const nameOf = (id) => {
    const d = districts.find((x) => String(x.id) === String(id));
    return d ? localName(d, locale) : "";
  };

  const [selected, setSelected] = useState(String(defaultId || ""));
  const [text, setText] = useState(nameOf(defaultId));
  const [open, setOpen] = useState(false);

  // Match Bangla or English name, any case
  const q = text.trim().toLowerCase();
  const typing = q && q !== nameOf(selected).toLowerCase();
  const matches = typing
    ? districts.filter((d) => d.name_bn.includes(q) || d.name_en.toLowerCase().includes(q))
    : districts;

  function choose(d) {
    setSelected(d ? String(d.id) : "");
    setText(d ? localName(d, locale) : "");
    setOpen(false);
  }

  function onKeyDown(e) {
    if (e.key === "Escape") setOpen(false);
    // Enter picks the first match instead of sending the form
    if (e.key === "Enter" && open) {
      e.preventDefault();
      if (matches[0]) choose(matches[0]);
    }
  }

  return (
    <div className="relative">
      <input type="hidden" name={name} value={selected} />
      <input
        type="search"
        role="combobox"
        aria-label={t("search.district")}
        aria-expanded={open}
        aria-controls="district-options"
        autoComplete="off"
        value={text}
        placeholder={`${t("search.any")} — ${t("districts.typeName")}`}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
          if (!e.target.value) setSelected(""); // cleared = any district
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          setText(nameOf(selected)); // half-typed text goes back to the chosen name
        }}
        onKeyDown={onKeyDown}
        className={className}
      />

      {open && (
        // onMouseDown + preventDefault: pick before the box loses focus
        <ul id="district-options" role="listbox" className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-stone-200 bg-white shadow-lg">
          {!typing && (
            <li role="option" aria-selected={!selected} onMouseDown={(e) => { e.preventDefault(); choose(null); }} className="cursor-pointer px-3 py-2.5 hover:bg-brand-light">
              {t("search.any")}
            </li>
          )}
          {matches.map((d) => (
            <li
              key={d.id}
              role="option"
              aria-selected={String(d.id) === selected}
              onMouseDown={(e) => { e.preventDefault(); choose(d); }}
              className={`cursor-pointer px-3 py-2.5 hover:bg-brand-light ${String(d.id) === selected ? "font-semibold text-brand-dark" : ""}`}
            >
              {localName(d, locale)}
              {locale !== "en" && <span className="ml-1 text-sm text-stone-400">{d.name_en}</span>}
            </li>
          ))}
          {matches.length === 0 && <li className="px-3 py-2.5 text-stone-500">{t("districts.noMatch")}</li>}
        </ul>
      )}
    </div>
  );
}
