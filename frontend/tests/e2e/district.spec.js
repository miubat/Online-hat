// FR-11: a buyer taps a district and sees what is on sale there, by category, without searching
const { test, expect } = require("@playwright/test");
const { bn, makeSellerWithProduct } = require("./helpers");

test("buyer opens a district and sees its products by category", async ({ page }) => {
  const title = `UI District Gur ${Date.now()}`;
  await makeSellerWithProduct({ title }); // shop in Dhaka, first sub-category of the first category

  // Home -> all districts
  await page.goto("/");
  await page.getByRole("link", { name: new RegExp(bn.districts.allDistricts) }).click();
  await expect(page).toHaveURL(/\/districts$/);
  await expect(page.getByRole("heading", { name: bn.districts.division.Dhaka })).toBeVisible();

  // Tap Dhaka (not "Dhaka Division" heading, the district tile)
  await page.getByRole("link", { name: /^ঢাকা/ }).click();
  await expect(page).toHaveURL(/\/districts\/\d+$/);
  await expect(page.getByRole("heading", { level: 1, name: /ঢাকা/ })).toBeVisible();

  // The new product is right there under its category, no search needed
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();

  // Category chips jump down to their section
  const chips = page.getByRole("navigation", { name: bn.districts.available });
  await chips.getByRole("link").first().click();
  await expect(page).toHaveURL(/#cat-\d+$/);
});

test("search filter: type part of a district name and pick it", async ({ page }) => {
  await page.goto("/products");
  await page.getByText(bn.search.filters).click();

  // Typing "রাজ" shows Rajshahi (and Rajbari), not Dhaka
  const box = page.getByRole("combobox", { name: bn.search.district });
  await box.fill("রাজ");
  await expect(page.getByRole("option", { name: /ঢাকা/ })).toHaveCount(0);
  await page.getByRole("option", { name: /রাজশাহী/ }).click();
  await expect(box).toHaveValue("রাজশাহী");

  // English works too, and Enter picks the first match
  await box.fill("sylh");
  await box.press("Enter");
  await expect(box).toHaveValue("সিলেট");

  await page.getByRole("button", { name: bn.search.apply }).click();
  await expect(page).toHaveURL(/district_id=\d+/);
  await expect(page.getByRole("combobox", { name: bn.search.district })).toHaveValue("সিলেট");
});
