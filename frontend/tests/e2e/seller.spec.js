// Flow A: a new seller opens a shop, adds a product in 3 steps (with a big camera photo),
// then confirms, ships and delivers an order
const { test, expect } = require("@playwright/test");
const { bn, api, apiLogin, uiLogin, bigPhoto, randomPhone } = require("./helpers");

test("seller opens a shop, adds a product, and handles an order", async ({ page }) => {
  const run = Date.now();
  const shopName = `UI দোকান ${run}`;
  const title = `UI Patali ${run}`;

  // Log in from the seller page and choose "I want to sell"
  await page.goto("/seller");
  await page.getByRole("link", { name: bn.pitch.cta }).click(); // the big "open your shop" button
  await uiLogin(page, randomPhone("013"), { role: "seller", name: "UI Seller" });

  // First time: open the shop
  await expect(page.getByRole("heading", { name: bn.seller.setupTitle })).toBeVisible();
  await page.getByLabel(bn.seller.shop.name).fill(shopName);
  await page.getByRole("radio", { name: new RegExp(`^${bn.seller.shop.sellTypes.both.title}`) }).check(); // retail and wholesale
  await page.getByLabel(bn.seller.shop.district, { exact: true }).selectOption({ label: "রাজশাহী" });
  await page.getByRole("button", { name: bn.seller.shop.save }).click();
  await expect(page.getByRole("heading", { name: shopName })).toBeVisible();

  // Add a product in 3 steps
  await page.getByRole("link", { name: bn.seller.addProduct }).click();

  // Step 1: a big photo. The server only takes 2 MB, so this works only if the app shrinks it.
  const photo = await bigPhoto(page);
  expect(photo.buffer.length).toBeGreaterThan(2 * 1024 * 1024);
  await page.locator('input[type="file"]').setInputFiles(photo);
  await expect(page.locator("img").first()).toBeVisible();
  await page.getByRole("button", { name: bn.seller.product.next }).click();

  // Step 2: name and category
  const { categories } = await api("GET", "/api/categories");
  const gur = categories.flatMap((c) => c.children).find((c) => c.name_en === "Gur");
  await page.getByLabel(bn.seller.product.title).fill(title);
  await page.getByLabel(bn.seller.product.category).selectOption(String(gur.id));
  await page.getByRole("button", { name: bn.seller.product.next }).click();

  // Step 3: retail price and stock, plus a wholesale price per mon
  await page.getByLabel(bn.seller.product.retailPrice).fill("250");
  await page.getByLabel(bn.seller.product.stock).fill("40");
  await page.getByLabel(bn.seller.product.wholesale).check();
  await page.getByLabel(bn.seller.product.wholesalePrice).fill("9000");
  await page.getByLabel(bn.seller.product.minQty).fill("2");
  await page.getByRole("button", { name: bn.seller.product.publish }).click();

  await expect(page).toHaveURL(/\/seller\/products$/);
  await expect(page.getByText(title)).toBeVisible();

  // The product is public, with a small photo and both prices
  const { products } = await api("GET", `/api/products?q=${encodeURIComponent(title)}`);
  const product = products[0];
  expect(product.images).toHaveLength(1);
  expect(product.wholesale).toEqual({ price: 9000, unit: "mon", min_qty: 2 });
  const saved = await fetch(`http://localhost:4000${product.images[0].url}`).then((r) => r.arrayBuffer());
  expect(saved.byteLength).toBeLessThan(2 * 1024 * 1024);

  // A buyer orders it
  const buyer = await apiLogin(randomPhone(), "buyer", "Order Buyer");
  const address = { name: "Order Buyer", phone: "01755555555", district_id: 1, details: "House 3, Road 4" };
  await api("POST", "/api/orders", { body: { items: [{ product_id: product.id, qty: 2 }], address }, token: buyer });

  // Seller: New -> confirm
  await page.goto("/seller/orders");
  const card = page.locator("article", { hasText: title });
  await expect(card).toBeVisible();
  await expect(card.getByText("01755555555")).toBeVisible();
  await card.getByRole("button", { name: bn.seller.orders.confirm }).click();
  await expect(card).toHaveCount(0);

  // Confirmed -> ship with courier and tracking
  await page.getByRole("button", { name: bn.seller.orders.tabs.confirmed }).click();
  await card.getByRole("button", { name: bn.seller.orders.ship }).click();
  await card.getByLabel(bn.seller.orders.courier).fill("Pathao");
  await card.getByLabel(bn.seller.orders.tracking).fill("PT-998877");
  await card.getByRole("button", { name: bn.seller.orders.ship, exact: true }).click();
  await expect(card).toHaveCount(0);

  // Shipped -> delivered
  await page.getByRole("button", { name: bn.seller.orders.tabs.shipped }).click();
  await expect(card.getByText(/PT-998877/)).toBeVisible();
  await card.getByRole("button", { name: bn.seller.orders.deliver }).click();
  await expect(card).toHaveCount(0);

  await page.getByRole("button", { name: bn.seller.orders.tabs.delivered }).click();
  await expect(card).toBeVisible();
});
