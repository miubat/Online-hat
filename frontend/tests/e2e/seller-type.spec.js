// FR-04: a seller picks retail / wholesale / both, and the panel and product form follow it
const { test, expect } = require("@playwright/test");
const { bn, api, uiLogin, randomPhone, SMALL_PHOTO } = require("./helpers");

const s = bn.seller;

// New seller opens a shop of this type; returns the shop name
async function openShop(page, type) {
  const shopName = `UI ${type} ${Date.now()}`;
  await page.goto("/seller");
  await page.getByRole("link", { name: bn.pitch.cta }).click();
  await uiLogin(page, randomPhone("013"), { role: "seller", name: "Type Seller" });

  await page.getByLabel(s.shop.name).fill(shopName);
  await page.getByRole("radio", { name: new RegExp(`^${s.shop.sellTypes[type].title}`) }).check();
  await page.getByLabel(s.shop.district, { exact: true }).selectOption({ label: "নাটোর" });
  await page.getByRole("button", { name: s.shop.save }).click();
  await expect(page.getByRole("heading", { name: shopName })).toBeVisible();
  return shopName;
}

// Photo + name + category, then stop at step 3 (price)
async function startProduct(page, title) {
  await page.getByRole("link", { name: s.addProduct }).click();
  await page.locator('input[type="file"]').setInputFiles(SMALL_PHOTO);
  await page.getByRole("button", { name: s.product.next }).click();

  const { categories } = await api("GET", "/api/categories");
  const gur = categories.flatMap((c) => c.children).find((c) => c.name_en === "Gur");
  await page.getByLabel(s.product.title).fill(title);
  await page.getByLabel(s.product.category).selectOption(String(gur.id));
  await page.getByRole("button", { name: s.product.next }).click();
  await expect(page.getByLabel(s.product.retailPrice)).toBeVisible();
}

test("retail seller: no wholesale price anywhere", async ({ page }) => {
  await openShop(page, "retail");
  await expect(page.getByText(s.typeBadge.retail)).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(s.wholesaleBoard) })).toHaveCount(0);

  await startProduct(page, `UI Retail Gur ${Date.now()}`);
  await expect(page.getByLabel(s.product.wholesale)).toHaveCount(0);
  await expect(page.getByLabel(s.product.wholesalePrice)).toHaveCount(0);
});

test("wholesale seller: request board first, wholesale price always asked", async ({ page }) => {
  await openShop(page, "wholesale");
  await expect(page.getByText(s.typeBadge.wholesale)).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(s.wholesaleBoard) })).toBeVisible();

  const title = `UI Wholesale Gur ${Date.now()}`;
  await startProduct(page, title);
  await expect(page.getByText(s.product.wholesaleOnly)).toBeVisible();
  await expect(page.getByLabel(s.product.wholesale)).toHaveCount(0); // no tick box, it is always on

  await page.getByLabel(s.product.retailPrice).fill("220");
  await page.getByLabel(s.product.stock).fill("400");
  await page.getByLabel(s.product.wholesalePrice).fill("8000");
  await page.getByLabel(s.product.minQty).fill("3");
  await page.getByRole("button", { name: s.product.publish }).click();
  await expect(page).toHaveURL(/\/seller\/products$/);

  const { products } = await api("GET", `/api/products?q=${encodeURIComponent(title)}`);
  expect(products[0].wholesale).toEqual({ price: 8000, unit: "mon", min_qty: 3 });
});
