// Calls the Kheto API.
// Server side: straight to the backend. Browser: /api on this site (Next forwards it).
const BASE = typeof window === "undefined" ? process.env.BACKEND_URL || "http://localhost:4000" : "";

// Throws an Error with .code (e.g. "OUT_OF_STOCK"), .status and .data on failure
export async function api(path, { method = "GET", body, form, token } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (form) {
    payload = form; // FormData, for photo uploads
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: payload, cache: "no-store" });
  } catch {
    throw Object.assign(new Error("NETWORK_ERROR"), { code: "NETWORK_ERROR", status: 0, data: {} });
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = data.error || "SERVER_ERROR";
    throw Object.assign(new Error(code), { code, status: res.status, data });
  }
  return data;
}

// Server pages: returns null instead of throwing on 404
export async function apiOrNull(path) {
  try {
    return await api(path);
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}
