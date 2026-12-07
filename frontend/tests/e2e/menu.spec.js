// Side menu: ☰ on phones opens all sections; wide screens keep it open on the left
const { test, expect } = require("@playwright/test");
const { bn } = require("./helpers");

test("phone: ☰ opens the menu, a link goes there and closes it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: bn.menu.open }).click();
  const menu = page.getByRole("dialog", { name: bn.menu.title });
  await expect(menu).toBeVisible();
  await menu.getByRole("link", { name: bn.rfq.title }).click();
  await expect(page).toHaveURL(/\/requests$/);
  await expect(menu).toBeHidden();
});

test("wide screen: menu stays on the left, no bottom menu", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1366, height: 800 } });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: bn.menu.title }).getByRole("link", { name: bn.dordam.title })).toBeVisible();
  await expect(page.getByRole("button", { name: bn.menu.open })).toBeHidden();
  await context.close();
});

test("phone: menu shows sub-categories under each category", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: bn.menu.open }).click();
  const menu = page.getByRole("dialog", { name: bn.menu.title });

  // Categories -> Fruits -> Mango
  await menu.locator("summary", { hasText: bn.menu.categories }).click();
  await menu.locator("summary", { hasText: "ফল" }).click();
  await expect(menu.getByRole("link", { name: bn.menu.allIn.replace("{name}", "ফল") })).toBeVisible();
  await menu.getByRole("link", { name: /^আম/ }).click();
  await expect(page).toHaveURL(/\/products\?category_id=\d+$/);
  await expect(menu).toBeHidden();

  // Mango page: its name on top, and mango products below
  await expect(page.getByRole("heading", { level: 1, name: "আম" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Himsagar|ল্যাংড়া/ }).first()).toBeVisible();

  // Chips switch to another sub-category of Fruits
  await page.getByRole("navigation", { name: bn.menu.categories }).getByRole("link", { name: /^লিচু/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "লিচু" })).toBeVisible();
});
