// NFR-10: help for people who find reading or typing hard
//   FR-29 listen button, FR-30 help call button, FR-14 voice search button
const { test, expect } = require("@playwright/test");
const { bn } = require("./helpers");

test("listen and help buttons are on every page", async ({ page }) => {
  await page.goto("/products");

  // 📞 Help calls the helpline
  const help = page.getByRole("link", { name: new RegExp(bn.voice.help) });
  await expect(help).toHaveAttribute("href", "tel:01700000000");

  // 🔊 Listen: starts reading (button turns into Stop), or says the phone has no Bangla voice
  await page.getByRole("button", { name: bn.voice.listen }).click();
  await expect(page.getByRole("button", { name: bn.voice.stop }).or(page.getByText(bn.voice.noVoice)).first()).toBeVisible();
});

test("voice search button shows only where the browser can listen", async ({ page }) => {
  await page.goto("/");
  const canListen = await page.evaluate(() => Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
  await expect(page.getByRole("button", { name: bn.voice.speak })).toHaveCount(canListen ? 1 : 0);
});
