"use client";
// API calls as the logged-in user. If the login is no longer valid
// (expired token or suspended account), log out so the page shows "please log in".
import { api } from "./api";
import { session } from "./store";

export function useAuthApi() {
  return async (path, options = {}) => {
    const current = session.get();
    try {
      return await api(path, { ...options, token: current?.token });
    } catch (err) {
      if (err.status === 401 || err.code === "ACCOUNT_SUSPENDED") session.set(null);
      throw err;
    }
  };
}
