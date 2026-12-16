import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
test("landing intro plays once and never blocks the menu", async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ reducedMotion: "no-preference" });
    const origin = process.env.VENOUS_PREVIEW_URL ?? "http://localhost:3000/";
    await page.addInitScript(() => {
      window.intros = 0;
      document.addEventListener("animationstart", event => {
        if (event.animationName === "intro-dismiss") window.intros++;
      });
    });
    await page.goto(origin);
    await page.waitForFunction(() => window.intros === 1);
    await page.locator("[data-intro]").waitFor({ state: "detached" });
    await page.locator('header a[href="/cart"]').first().click();
    await page.waitForURL("**/cart");
    await page.locator('main:visible a[href="/#menu"]').click();
    await page.waitForURL("**/#menu");
    await page.locator("#menu:visible").waitFor();
    assert.equal(await page.evaluate(() => window.intros), 1);
    await page.goto(origin + "?return");
    assert.equal(await page.evaluate(() => window.intros), 0);
    const direct = await browser.newPage();
    await direct.goto(origin + "#menu");
    assert.equal(await direct.locator("[data-intro]").count(), 0);
  } finally {
    await browser.close();
  }
});
