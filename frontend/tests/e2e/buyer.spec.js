// Flow B: a buyer finds a product, logs in at checkout, orders with Cash on Delivery, then cancels
const { test, expect } = require("@playwright/test");
const { bn, makeSellerWithProduct, uiLogin, randomPhone } = require("./helpers");

test("buyer searches, adds to cart, orders with COD and cancels", async ({ page }) => {
  const title = `UI Gur ${Date.now()}`;
  await makeSellerWithProduct({ title, price: 120, unit: "kg", stock: 10 });

  // Search from the top bar
  await page.goto("/");
  await page.getByRole("searchbox", { name: bn.nav.search }).fill(title);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/products\?q=/);
  await page.getByRole("link", { name: new RegExp(title) }).click();

  // Product page: 1 kg -> 1.5 kg, add to cart
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await page.getByRole("button", { name: "+" }).click();
  await expect(page.getByText("১.৫ কেজি")).toBeVisible();
  await page.getByRole("button", { name: bn.product.addToCart }).click();
  await page.getByRole("link", { name: bn.product.added }).click();

  // Cart: 1.5 kg x ৳120 = ৳180
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByText(title)).toBeVisible();
  await expect(page.getByText("৳১৮০").first()).toBeVisible();
  await page.getByRole("link", { name: bn.cart.checkout }).click();

  // Checkout asks to log in, then comes back here
  await page.getByRole("link", { name: bn.login.title }).click();
  await uiLogin(page, randomPhone(), { role: "buyer", name: "UI Buyer" });
  await expect(page).toHaveURL(/\/checkout$/);

  // Name and phone are filled in from the account
  await expect(page.getByLabel(bn.checkout.name)).toHaveValue("UI Buyer");
  await page.getByLabel(bn.checkout.district, { exact: true }).selectOption({ label: "ঢাকা" });
  await page.getByLabel(bn.checkout.details).fill("বাসা ১২, রোড ৫, মিরপুর");

  // Total = ৳180 + ৳60 delivery in Dhaka
  await expect(page.getByText("৳২৪০")).toBeVisible();
  await page.getByRole("button", { name: bn.checkout.place }).click();

  // Order placed, cart emptied
  await expect(page).toHaveURL(/\/orders\?placed=1/);
  await expect(page.getByText(bn.orders.placed)).toBeVisible();
  await page.getByRole("link", { name: new RegExp(title) }).click();

  // Cancel while new
  await expect(page.getByText(bn.status.pending, { exact: true })).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: bn.orders.cancel }).click();
  await expect(page.getByText(bn.status.cancelled, { exact: true })).toBeVisible();

  await page.goto("/cart");
  await expect(page.getByText(bn.cart.empty)).toBeVisible();
});

test("search filter: wholesale only hides retail-only products", async ({ page }) => {
  const title = `UI Retail Only ${Date.now()}`;
  await makeSellerWithProduct({ title });

  await page.goto(`/products?q=${encodeURIComponent(title)}`);
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();

  await page.getByText(bn.search.filters).click();
  await page.getByLabel(bn.search.wholesaleOnly).check();
  await page.getByRole("button", { name: bn.search.apply }).click();
  await expect(page).toHaveURL(/type=wholesale/);
  await expect(page.getByText(bn.search.noResults)).toBeVisible();
});
