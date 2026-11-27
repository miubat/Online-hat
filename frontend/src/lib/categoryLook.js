// A picture (emoji) and soft colour for each category, so people find things without reading much.
// Keys are the English names from the category seed; unknown ones get a basket.
// Only older emoji that show on old phones too (no 🫘 🫗, they appear as empty boxes there).
const LOOKS = {
  Sweeteners: { icon: "🍯", bg: "bg-amber-100" },
  Gur: { icon: "🍯", bg: "bg-amber-100" },
  Honey: { icon: "🍯", bg: "bg-yellow-100" },
  "Rice & Grains": { icon: "🌾", bg: "bg-yellow-50" },
  Rice: { icon: "🍚", bg: "bg-stone-100" },
  Chira: { icon: "🌾", bg: "bg-yellow-50" },
  Muri: { icon: "🍿", bg: "bg-orange-50" },
  Flour: { icon: "🌾", bg: "bg-stone-100" },
  Pulses: { icon: "🥣", bg: "bg-orange-100" },
  Fruits: { icon: "🥭", bg: "bg-orange-100" },
  Mango: { icon: "🥭", bg: "bg-orange-100" },
  Lychee: { icon: "🍒", bg: "bg-rose-100" },
  Jackfruit: { icon: "🍈", bg: "bg-lime-100" },
  Pineapple: { icon: "🍍", bg: "bg-yellow-100" },
  Vegetables: { icon: "🥬", bg: "bg-green-100" },
  Potato: { icon: "🥔", bg: "bg-amber-50" },
  Onion: { icon: "🧅", bg: "bg-rose-50" },
  Garlic: { icon: "🧄", bg: "bg-stone-100" },
  Spices: { icon: "🌶️", bg: "bg-red-100" },
  Turmeric: { icon: "🌿", bg: "bg-yellow-100" },
  Chili: { icon: "🌶️", bg: "bg-red-100" },
  Oils: { icon: "🛢️", bg: "bg-yellow-50" },
  "Mustard Oil": { icon: "🌼", bg: "bg-yellow-100" },
  Dairy: { icon: "🥛", bg: "bg-sky-50" },
  Ghee: { icon: "🧈", bg: "bg-yellow-50" },
  "Dried Fish": { icon: "🐟", bg: "bg-sky-100" },
};

export const categoryLook = (nameEn) => LOOKS[nameEn] || { icon: "🧺", bg: "bg-stone-100" };
