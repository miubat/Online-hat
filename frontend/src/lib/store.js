"use client";
// Small saved values (in localStorage) that components can watch.
// Used for the login session and the cart (the cart lives on the phone).
import { useSyncExternalStore } from "react";

function savedValue(key, fallback) {
  let cache;
  const listeners = new Set();

  const get = () => {
    if (cache === undefined) {
      try {
        cache = JSON.parse(localStorage.getItem(key)) ?? fallback;
      } catch {
        cache = fallback;
      }
    }
    return cache;
  };

  const set = (value) => {
    cache = value;
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // private mode or full storage: keep it in memory only
    }
    listeners.forEach((l) => l());
  };

  const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  return { get, set, subscribe, fallback };
}

// { token, user } or null
export const session = savedValue("kheto_session", null);

// Cart: [{ product_id, qty, title, price, unit, image, stock, shop: { name, slug } }]
export const cart = savedValue("kheto_cart", []);

// Last delivery address, filled in next time: { name, phone, district_id, upazila, details }
export const lastAddress = savedValue("kheto_address", null);

// Read a saved value in a component; re-renders when it changes.
// On the server and the very first paint it is undefined ("not known yet"),
// so pages can show "loading" instead of wrongly showing "logged out" or "empty cart".
export function useSaved(store) {
  return useSyncExternalStore(store.subscribe, store.get, () => undefined);
}
