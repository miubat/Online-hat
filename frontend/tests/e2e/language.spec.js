// NFR-02: Bangla by default, English with one tap, and the choice is remembered
const { test, expect } = require("@playwright/test");
const { bn } = require("./helpers");
const en = require("../../messages/en.json");

test("switch Bangla -> English -> Bangla", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: bn.app.tagline })).toBeVisible();

  await page.getByRole("button", { name: bn.common.language }).click();
  await expect(page.getByRole("heading", { name: en.app.tagline })).toBeVisible();

  // Remembered on the next page
  await page.goto("/products");
  await expect(page.getByRole("button", { name: en.search.apply })).toBeVisible();

  await page.getByRole("button", { name: en.common.language }).click();
  await expect(page.getByRole("button", { name: bn.search.apply })).toBeVisible();
});
