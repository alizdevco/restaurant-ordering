import assert from "node:assert/strict";
import { test } from "node:test";
import { chromium } from "playwright-core";

test("empty cart stays centered and leads back to the menu", async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    const main = page.getByRole("main");
    const heading = main.getByRole("heading", { level: 1 });
    const menuLink = main.getByRole("link", { name: "مشاهدهٔ منو" });
    const preview = process.env.VENOUS_PREVIEW_URL ?? "http://localhost:3000";

    for (const viewport of [
      { width: 320, height: 568 },
      { width: 375, height: 812 },
      { width: 667, height: 375 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto(new URL("/cart", preview).href);
      await menuLink.waitFor();
      await page.evaluate(() => document.fonts.ready);

      const title = await heading.boundingBox();
      const link = await menuLink.boundingBox();
      assert.ok(title && link);
      const midpoint = title.y + title.height / 2;
      assert.ok(Math.abs(midpoint - viewport.height / 2) <= viewport.height * 0.15);
      assert.equal(await heading.textContent(), "سبد خرید شما خالی است.");
      assert.equal(await main.locator('section svg[aria-hidden="true"]').count(), 1);
      assert.ok(link.height >= 48 && link.y + link.height <= viewport.height);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), viewport.width);
    }

    await main.getByRole("link", { name: "کباب ونوس" }).focus();
    await page.keyboard.press("Tab");
    assert.ok(await menuLink.evaluate((element) => element.matches(":focus-visible")));
    await page.keyboard.press("Enter");
    await page.waitForURL("**/#menu");
  } finally {
    await browser.close();
  }
});

test("edit dishes, validate courier details and complete a demo order", async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(6000);
    await page.goto(new URL("/#menu", process.env.VENOUS_PREVIEW_URL ?? "http://localhost:3000").href);
    await page.locator("#menu section>ul>li button").first().click();
    await page.locator('#menu aside a[href="/cart"]').click();
    await page.waitForURL("**/cart");
    const main = page.locator("main:visible");
    const button = name => main.getByRole("button", { name }).first();
    await button(/افزایش تعداد/).click();
    await button(/کاهش تعداد/).click();
    await button(/حذف/).waitFor();
    await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
    for (const width of [390, 1280, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.equal(await main.getByText("خلاصه سفارش").isVisible(), width >= 1024);
      assert.ok(await button(/ادامه خرید/).isVisible());
      if (process.env.CART_SCREEN) await page.screenshot({path: process.env.CART_SCREEN + width + ".jpg"});
    }
    const sides = main.getByRole("region", { name: "مخلفات پیشنهادی" });
    assert.equal(await sides.locator("img").count(), 2);
    const notes = main.getByRole("button", { name: /توضیحات روی سفارش/ });
    await notes.click();
    const sheet = page.getByRole("dialog", { name: "توضیحات روی سفارش" });
    const save = sheet.getByRole("button", { name: "ثبت توضیحات" });
    assert.ok(await save.isDisabled());
    await sheet.getByRole("button", { name: "تماس" }).click();
    assert.ok(await save.isEnabled());
    await sheet.getByRole("textbox").fill("پیاز جدا");
    await save.click();
    await notes.click();
    await sheet.getByRole("textbox").fill("تغییر موقت");
    await page.keyboard.press("Escape");
    assert.match(await notes.innerText(), /پیاز جدا/);
    await button(/افزودن .* به سبد خرید/).click();
    assert.equal(await main.locator("ul li").count(), 2);
    await button(/ادامه خرید/).click();
    await page.getByRole("dialog").getByRole("button", { name: "بستن" }).click();
    assert.equal(await main.locator("ul li").count(), 2);
    await button(/ادامه خرید/).click();
    await login(page);
    await main.getByText("ارسال با پیک").click();
    assert.equal(await main.getByRole("textbox").count(), 1);
    assert.equal(await main.getByRole("combobox").count(), 0);
    const summary = main.getByRole("complementary", { name: "خلاصه سفارش" });
    await summary.getByText("جمع اقلام", { exact: true }).waitFor();
    await summary.getByText("۴۵٬۰۰۰ تومان", { exact: true }).waitFor();
    const checkout = await button("پرداخت و ثبت سفارش").boundingBox();
    assert.ok(checkout && checkout.width > 270 && checkout.y + checkout.height <= 844);
    await button("پرداخت و ثبت سفارش").click();
    const addressField = main.getByRole("textbox", { name: /نشانی تحویل/ });
    assert.ok(await addressField.evaluate(input => !input.validity.valid));
    await addressField.fill("خیابان ساری");
    await button("ذخیره نشانی").click();
    assert.equal(await main.getByRole("textbox").count(), 0);
    await button("تغییر نشانی").click();
    assert.equal(await addressField.inputValue(), "خیابان ساری");
    await addressField.fill("خیابان دیگر");
    await button("انصراف").click();
    const details = summary.locator("details");
    assert.equal(await details.getByText("09123456789").isVisible(), false);
    await details.getByText("جزئیات سفارش").click();
    await details.getByText("09123456789").waitFor();
    await details.getByText("پیاز جدا").waitFor();
    await button(/بازگشت به سبد/).click();
    await button(/ادامه خرید/).click();
    assert.equal(await main.getByRole("textbox").count(), 0);
    await main.getByText("خیابان ساری", { exact: true }).waitFor();
    await button("تغییر نشانی").click();
    await addressField.fill("خیابان ساری، پلاک ۱۲");
    await button("پرداخت و ثبت سفارش").click();
    await main.getByRole("heading", { name: "سفارشت ثبت شد" }).waitFor();
    assert.match(await main.getByText(/شمارهٔ سفارش/).innerText(), /[۰-۹]{6}/);
    assert.equal(await main.getByText(/تومان|وضعیت سفارش|نشانی تحویل/).count(), 0);
    await main.getByRole("link", { name: "بازگشت به منو", exact: true }).waitFor();
    await button("پیگیری سفارش").click();
    await main.getByText("منتظر تأیید رستورانیم").waitFor();
    await main.getByText(/پلاک ۱۲/).waitFor();
    await page.reload();
    await page.addStyleTag({content:"nextjs-portal{display:none!important}"});
    await button("جزئیات سفارش").click();
    await button("بستن").click();
    await button("لغو سفارش").click();
    await button("حفظ سفارش").click();
    await button("لغو سفارش").click();
    await button("تأیید لغو سفارش").click();
    await main.getByText("سفارشت لغو شد").waitFor();
    await page.reload();
    await main.getByText("سفارشت لغو شد").waitFor();
    await page.addStyleTag({content:"nextjs-portal{display:none!important}"});
    await button("سفارش مجدد").click();
    await button("ادامه خرید").waitFor();
  } finally {
    await browser.close();
  }
});


test("pickup skips courier fields and fees, and allows payment on receipt", async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.goto(new URL("/cart", process.env.VENOUS_PREVIEW_URL ?? "http://localhost:3000").href);
    await page.evaluate(() => localStorage.setItem("venous:demo-cart:v1", JSON.stringify([
      { optionId: "test", name: "کباب", quantity: 1, priceToman: 200000, sizeName: null }
    ])));
    await page.reload();
    await page.getByRole("button", { name: /ادامه خرید/ }).click();
    await login(page, "خیابان تهران، پلاک ۱۰");
    await page.reload();
    await page.getByRole("button", { name: /ادامه خرید/ }).click();
    const delivery = page.getByRole("group", { name: "روش تحویل سفارش" });
    await delivery.getByText("خیابان تهران، پلاک ۱۰").waitFor();
    await delivery.getByText("ارسال با پیک").click();
    await page.getByRole("button", { name: "تغییر نشانی" }).waitFor();
    assert.equal(await page.getByRole("textbox").count(), 0);
    await delivery.getByText("دریافت حضوری از کباب ونوس").click();
    assert.equal(await page.getByLabel(/نشانی تحویل/).count(), 0);
    assert.equal(await page.getByRole("textbox").count(), 0);
    assert.equal(await page.getByRole("combobox").count(), 0);
    const summary = page.getByRole("complementary", { name: "خلاصه سفارش" });
    await summary.getByText("۰ تومان", { exact: true }).waitFor();
    await page.getByText("هنگام دریافت").click();
    await page.getByRole("button", { name: "ثبت سفارش", exact: true }).click();
    await page.getByRole("heading", { name: "سفارشت ثبت شد" }).waitFor();
    await page.getByRole("button", { name: "پیگیری سفارش" }).click();
    await page.clock.install();
    await page.getByRole("button",{name:"لغو سفارش"}).click();
    await page.clock.fastForward(61000);
    await page.getByText(/آماده‌سازی شروع/).waitFor();
    assert.equal(await page.getByRole("button",{name:"لغو سفارش"}).count(),0);
    await page.clock.fastForward(60000);
    await page.locator('[aria-current="step"]').filter({ hasText: "آمادهٔ دریافت حضوری" }).waitFor({ timeout: 15000 });
    await page.getByRole("link", { name: "بازگشت به منو", exact: true }).click();
    await page.waitForURL("**/#menu");
  } finally {
    await browser.close();
  }
});

async function login(page, address) {
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("شماره موبایل").fill("۰۹۱۲۳۴۵۶۷۸۹");
  await dialog.getByText("دریافت کد تأیید").click();
  await dialog.getByLabel("کد تأیید").fill("۱۲۳۴");
  await dialog.getByText("تأیید و ادامه").click();
  await dialog.getByLabel("نام", { exact: true }).fill("مهمان");
  await dialog.getByLabel("نام خانوادگی").fill("ونوس");
  if (address) await dialog.getByLabel(/نشانی تحویل/).fill(address);
  await dialog.getByText("ثبت‌نام و ادامه").click();
  await dialog.waitFor({ state: "hidden" });
}
