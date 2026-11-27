// FR-27 / FR-28: bargaining like a village haat, and buying wholesale.
// Buyer and seller each use their own phone (two browser windows).
const { test, expect } = require("@playwright/test");
const { bn, makeSellerWithProduct, uiLogin, randomPhone } = require("./helpers");

test("buyer and seller bargain, agree, and the buyer orders at the agreed price", async ({ page: buyer, browser }) => {
  const title = `UI Dordam ${Date.now()}`;
  const seller = await makeSellerWithProduct({ title, price: 200, unit: "kg", stock: 100 });

  // Buyer logs in, opens the product, taps "Bargain"
  await buyer.goto("/login");
  await uiLogin(buyer, randomPhone(), { role: "buyer", name: "রহিম" });
  await buyer.goto(`/products/${seller.product.id}`);
  await buyer.getByRole("button", { name: bn.buy.dordam }).click();

  // Ready-made prices: 190, 180, 170 (no typing needed)
  await buyer.getByRole("button", { name: "৳১৮০", exact: true }).click();
  await buyer.getByRole("button", { name: bn.buy.send }).click();
  await expect(buyer.getByText(bn.buy.sent)).toBeVisible();

  // Seller, on their own phone, sees a red number on the bargain tab and answers 190
  const sellerContext = await browser.newContext({ ...test.info().project.use });
  const sp = await sellerContext.newPage();
  await sp.goto("/login?next=/dordam");
  await uiLogin(sp, seller.phone);
  await expect(sp).toHaveURL(/\/dordam$/);
  await expect(sp.getByRole("link", { name: new RegExp(`${bn.nav.dordam}\\s*১`) })).toBeVisible();

  const sellerCard = sp.locator("article", { hasText: title });
  await expect(sellerCard.getByText("রহিম: ৳১৮০")).toBeVisible();
  await sellerCard.getByRole("button", { name: bn.dordam.myPrice }).click();
  await sellerCard.getByRole("button", { name: "৳১৯০", exact: true }).click();
  await sellerCard.getByRole("button", { name: bn.dordam.sendPrice }).click();
  await expect(sellerCard.getByText(bn.dordam.waiting)).toBeVisible();

  // Buyer agrees to 190, then buys right away
  await buyer.goto("/dordam");
  const buyerCard = buyer.locator("article", { hasText: title });
  await expect(buyerCard.getByText(`${seller.shop.shop_name}: ৳১৯০`)).toBeVisible();
  await buyerCard.getByRole("button", { name: "রাজি ৳১৯০" }).click();
  await expect(buyerCard.getByText(bn.dordam.status.accepted)).toBeVisible();
  await buyerCard.getByRole("button", { name: /এখনই কিনুন/ }).click();

  // Cart shows the deal price; 1 kg x ৳190
  await expect(buyer).toHaveURL(/\/cart$/);
  await expect(buyer.getByText(bn.cart.agreedPrice)).toBeVisible();
  await expect(buyer.getByText("৳১৯০ / কেজি")).toBeVisible();
  await buyer.getByRole("link", { name: bn.cart.checkout }).click();

  await buyer.getByLabel(bn.checkout.district, { exact: true }).selectOption({ label: "ঢাকা" });
  await buyer.getByLabel(bn.checkout.details).fill("বাসা ৭, রোড ২");
  await expect(buyer.getByText("৳২৫০")).toBeVisible(); // 190 + 60 delivery
  await buyer.getByRole("button", { name: bn.checkout.place }).click();
  await expect(buyer.getByText(bn.orders.placed)).toBeVisible();

  // The bargain now shows as ordered
  await buyer.goto("/dordam");
  await expect(buyer.locator("article", { hasText: title }).getByText(bn.dordam.status.ordered)).toBeVisible();

  await sellerContext.close();
});

test("buyer switches to wholesale (per mon, from the minimum) and adds it to the cart", async ({ page }) => {
  const title = `UI Paikari ${Date.now()}`;
  const seller = await makeSellerWithProduct({ title, price: 120, unit: "kg", stock: 400, wholesale: { price: 4000, min_qty: 2 } });

  await page.goto(`/products/${seller.product.id}`);
  await page.getByRole("button", { name: new RegExp(bn.buy.wholesale) }).click();

  // Starts at the minimum 2 mon: 2 x ৳4000 = ৳8000
  await expect(page.getByText("২ মণ", { exact: true })).toBeVisible();
  await expect(page.getByText("৳৮,০০০")).toBeVisible();
  await page.getByRole("button", { name: "+" }).click();
  await expect(page.getByText("৳১২,০০০")).toBeVisible();

  await page.getByRole("button", { name: bn.product.addToCart }).click();
  await page.getByRole("link", { name: bn.product.added }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByText(bn.buy.wholesale, { exact: true })).toBeVisible();
  await expect(page.getByText("৩ মণ", { exact: true })).toBeVisible();

  // Can't go below the wholesale minimum in the cart
  await page.getByRole("button", { name: "-" }).click();
  await expect(page.getByText("২ মণ", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "-" })).toBeDisabled();
});
