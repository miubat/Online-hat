// Shared helpers for the UI tests
const fs = require("fs");
const path = require("path");
const { expect } = require("@playwright/test");

const BACKEND = process.env.BACKEND_URL || "http://localhost:4000";

// Page text, so tests follow the real Bangla labels (Bangla is the default language)
const bn = require("../../messages/bn.json");

const SMALL_PHOTO = path.join(__dirname, "files", "photo.png");

// A random BD mobile number, so each test has fresh data
const randomPhone = (prefix = "017") => prefix + String(Math.floor(Math.random() * 1e8)).padStart(8, "0");

const adminPhone = () => fs.readFileSync(path.join(__dirname, ".admin-phone"), "utf8").trim();

// ---- Setup through the API (fast), for things the test is not about ----

async function api(method, url, { body, form, token } = {}) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  let payload = form;
  if (body) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const res = await fetch(BACKEND + url, { method, headers, body: payload });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${url} -> ${res.status} ${JSON.stringify(data)}`);
  return data;
}

// Log in by API; returns a token (role chosen if given)
async function apiLogin(phone, role, name) {
  const { devCode } = await api("POST", "/api/auth/otp/request", { body: { phone } });
  const { token, user } = await api("POST", "/api/auth/otp/verify", { body: { phone, code: devCode } });
  if (!role || user.role === role) return token;
  return (await api("PUT", "/api/auth/role", { body: { role, name }, token })).token;
}

// A seller with a shop and one product. Returns { phone, token, shop, product }
// wholesale: e.g. { price: 7000, min_qty: 2 } (per mon)
async function makeSellerWithProduct({ title, price = 120, unit = "kg", stock = 20, wholesale } = {}) {
  const phone = randomPhone("018");
  const token = await apiLogin(phone, "seller", "Test Seller");
  const { shop } = await api("PUT", "/api/seller/shop", { body: { shop_name: `Shop ${Date.now()}`, district_id: 1 }, token });

  const { categories } = await api("GET", "/api/categories");
  const form = new FormData();
  const fields = { title, category_id: categories[0].children[0].id, retail_price: price, retail_unit: unit, stock };
  if (wholesale) Object.assign(fields, { wholesale_price: wholesale.price, wholesale_unit: "mon", min_wholesale_qty: wholesale.min_qty });
  for (const [k, v] of Object.entries(fields)) form.append(k, String(v));
  form.append("photos", new Blob([fs.readFileSync(SMALL_PHOTO)], { type: "image/png" }), "photo.png");
  const { product } = await api("POST", "/api/seller/products", { form, token });

  return { phone, token, shop, product };
}

// ---- Steps in the browser ----

// Phone -> code (read from the test-code box) -> role and name for a new user
async function uiLogin(page, phone, { role, name } = {}) {
  await page.getByLabel(bn.login.phone).fill(phone);
  await page.getByRole("button", { name: bn.login.sendCode }).click();

  const hint = page.getByText(/টেস্ট কোড: \d{6}/);
  await expect(hint).toBeVisible();
  const code = (await hint.textContent()).match(/\d{6}/)[0];
  await page.getByLabel(bn.login.code).fill(code);
  await page.getByRole("button", { name: bn.login.verify, exact: true }).click();

  if (role) {
    await expect(page.getByText(bn.login.chooseRole)).toBeVisible();
    if (name) await page.getByLabel(bn.login.yourName).fill(name);
    await page.getByRole("button", { name: role === "seller" ? bn.login.roleSeller : bn.login.roleBuyer }).click();
  }
}

// A big camera-like photo (made in the browser): too large to upload unless the app shrinks it
async function bigPhoto(page) {
  const base64 = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 2400;
    canvas.height = 1800;
    const ctx = canvas.getContext("2d");
    // Random noise compresses badly, like a real detailed photo
    const img = ctx.createImageData(canvas.width, canvas.height);
    for (let i = 0; i < img.data.length; i++) img.data[i] = (Math.random() * 256) | 0;
    ctx.putImageData(img, 0, 0);
    const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
  });
  return { name: "camera.png", mimeType: "image/png", buffer: Buffer.from(base64, "base64") };
}

module.exports = { bn, api, apiLogin, makeSellerWithProduct, uiLogin, bigPhoto, randomPhone, adminPhone, SMALL_PHOTO };
