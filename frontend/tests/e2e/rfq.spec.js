// FR-17: wanted board. Buyer posts "20 mon needed", a seller offers on their own phone,
// the buyer takes the offer and orders at that price.
const { test, expect } = require("@playwright/test");
const { bn, api, makeSellerWithProduct, uiLogin, randomPhone } = require("./helpers");

test("buyer posts a need, seller offers, buyer takes it and orders", async ({ page: buyer, browser }) => {
  const run = Date.now();
  const what = `UI চাল ${run}`;
  const seller = await makeSellerWithProduct({ title: `UI Rice ${run}`, price: 80, unit: "kg", stock: 2000, wholesale: { price: 3000, min_qty: 5 } });

  // Buyer posts a need from the board
  await buyer.goto("/login?next=/requests");
  await uiLogin(buyer, randomPhone(), { role: "buyer", name: "পাইকার করিম" });
  await expect(buyer).toHaveURL(/\/requests$/);
  await buyer.getByRole("link", { name: bn.rfq.post }).click();

  const { categories } = await api("GET", "/api/categories");
  const rice = categories.flatMap((c) => c.children).find((c) => c.name_en === "Rice");
  await buyer.getByLabel(bn.rfq.form.what).fill(what);
  await buyer.getByLabel(bn.rfq.form.category).selectOption(String(rice.id));
  await buyer.getByRole("button", { name: bn.units.mon, exact: true }).click();
  await buyer.getByLabel(bn.rfq.form.howMuch).fill("20");
  await buyer.getByLabel(bn.rfq.form.district).selectOption({ label: "দিনাজপুর" });
  await buyer.getByRole("button", { name: bn.rfq.form.send }).click();

  await expect(buyer).toHaveURL(/\/requests\/\d+$/);
  const requestUrl = buyer.url();
  await expect(buyer.getByRole("heading", { name: new RegExp(what) })).toBeVisible();
  await expect(buyer.getByText(bn.rfq.noOffers)).toBeVisible();

  // Seller opens the need on their own phone and offers ৳3000 per mon
  const sellerContext = await browser.newContext({ ...test.info().project.use });
  const sp = await sellerContext.newPage();
  const path = new URL(requestUrl).pathname;
  await sp.goto(`/login?next=${path}`);
  await uiLogin(sp, seller.phone);
  await expect(sp).toHaveURL(new RegExp(`${path}$`));
  await sp.getByLabel(bn.rfq.chooseProduct).selectOption(String(seller.product.id));
  await sp.getByRole("button", { name: "৳৩,০০০", exact: true }).click();
  await sp.getByRole("button", { name: bn.rfq.sendOffer }).click();
  await expect(sp.getByText(bn.rfq.offerSent)).toBeVisible();
  await expect(sp.getByRole("button", { name: bn.rfq.updateOffer })).toBeVisible();

  // Buyer sees the offer (20 mon x 3000 = 60,000) and takes it
  await buyer.reload();
  const offer = buyer.locator("article", { hasText: seller.shop.shop_name });
  await expect(offer.getByText("৳৩,০০০/মণ")).toBeVisible();
  await expect(offer.getByText("মোট ৳৬০,০০০")).toBeVisible();
  buyer.once("dialog", (d) => d.accept());
  await offer.getByRole("button", { name: bn.rfq.choose }).click();
  await expect(offer.getByText(bn.rfq.chosen)).toBeVisible();

  // Buy at the offer price: it lands in the cart as a deal
  await offer.getByRole("button", { name: bn.rfq.buyNow }).click();
  await expect(buyer).toHaveURL(/\/cart$/);
  await expect(buyer.getByText(bn.cart.agreedPrice)).toBeVisible();
  await expect(buyer.getByText("২০ মণ", { exact: true })).toBeVisible();
  await buyer.getByRole("link", { name: bn.cart.checkout }).click();
  await buyer.getByLabel(bn.checkout.district, { exact: true }).selectOption({ label: "দিনাজপুর" });
  await buyer.getByLabel(bn.checkout.details).fill("আড়ত ৩, চালের বাজার");
  await buyer.getByRole("button", { name: bn.checkout.place }).click();
  await expect(buyer.getByText(bn.orders.placed)).toBeVisible();

  // The seller sees the offer was taken
  await sp.reload();
  await expect(sp.getByText(bn.rfq.chosen)).toBeVisible();
  await sellerContext.close();
});

test("the board is open to everyone and links to the form", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: bn.rfq.banner.replace("📢 ", "") }).click(); // the 📢 is a picture, not part of the name
  await expect(page).toHaveURL(/\/requests$/);
  await expect(page.getByRole("heading", { name: new RegExp(bn.rfq.title) })).toBeVisible();
});
