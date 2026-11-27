// Admin: look at a seller's NID photo and approve it; the shop then shows the Verified badge
const fs = require("fs");
const { test, expect } = require("@playwright/test");
const { bn, api, makeSellerWithProduct, uiLogin, adminPhone, SMALL_PHOTO } = require("./helpers");

test("admin approves a seller's NID", async ({ page }) => {
  const { token, shop } = await makeSellerWithProduct({ title: `UI NID ${Date.now()}` });
  const form = new FormData();
  form.append("nid_number", "1234567890");
  form.append("nid_photo", new Blob([fs.readFileSync(SMALL_PHOTO)], { type: "image/png" }), "nid.png");
  await api("POST", "/api/seller/verification", { form, token });

  // Log in as admin from the admin page
  await page.goto("/admin/verifications");
  await page.getByRole("link", { name: bn.login.title }).click();
  await uiLogin(page, adminPhone());
  await expect(page).toHaveURL(/\/admin\/verifications$/);

  // Private NID photo loads, then approve
  const card = page.locator("article", { hasText: shop.shop_name });
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: bn.admin.nid.showPhoto }).click();
  await expect(card.getByRole("img", { name: "NID" })).toBeVisible();

  page.once("dialog", (d) => d.accept());
  await card.getByRole("button", { name: bn.admin.nid.approve }).click();
  await expect(card).toHaveCount(0);

  // Public shop page now shows the badge
  await page.goto(`/${shop.slug}`);
  await expect(page.getByRole("heading", { name: bn.common.verified })).toBeVisible();
});

test("a buyer cannot open the admin panel", async ({ page }) => {
  await page.goto("/admin");
  await page.getByRole("link", { name: bn.login.title }).click();
  await uiLogin(page, "019" + String(Date.now()).slice(-8), { role: "buyer" });
  await page.goto("/admin");
  await expect(page.getByText(bn.admin.notAdmin)).toBeVisible();
});
