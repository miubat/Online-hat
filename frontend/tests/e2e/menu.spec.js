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
