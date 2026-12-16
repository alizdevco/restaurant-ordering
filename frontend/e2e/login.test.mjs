import assert from "node:assert/strict";
import { test } from "node:test";
import { chromium } from "playwright-core";

test("account dialog, retry, edit, session and logout", async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(4500);
    await page.goto(process.env.VENOUS_PREVIEW_URL ?? "http://localhost:3000");
    const dialog = page.getByRole("dialog");
    await page.locator('header a[href="/login"]').click();
    await dialog.waitFor();
    await page.waitForTimeout(360);
    if (process.env.LOGIN_SCREEN) await page.screenshot({path: process.env.LOGIN_SCREEN + "phone.jpg"});
    const phone = dialog.getByLabel("شماره موبایل");
    await phone.fill("123");
    await dialog.getByText("دریافت کد تأیید").click();
    await dialog.getByRole("alert").waitFor();
    await phone.fill("+989123456789");
    await dialog.getByText("دریافت کد تأیید").click();
    await dialog.getByText("ویرایش شماره").click();
    await phone.fill("۰۹۱۲۳۴۵۶۷۸۸");
    await dialog.getByText("دریافت کد تأیید").click();
    const code = dialog.getByLabel("کد تأیید");
    await code.fill("1111");
    await dialog.getByText("تأیید و ادامه").click();
    await dialog.getByRole("alert").waitFor();
    await page.waitForTimeout(300);
    if (process.env.LOGIN_SCREEN) await page.screenshot({path: process.env.LOGIN_SCREEN + "code.jpg"});
    await code.fill("١٢٣٤");
    await dialog.getByText("تأیید و ادامه").click();
    await dialog.getByLabel("نام", { exact: true }).fill("  ");
    await dialog.getByLabel("نام خانوادگی").fill("ونوس");
    await dialog.getByText("ثبت‌نام و ادامه").click();
    await dialog.getByRole("alert").waitFor();
    await dialog.getByLabel("نام", { exact: true }).fill("مهمان");
    await dialog.getByText("ثبت‌نام و ادامه").click();
    await dialog.waitFor({state:"hidden"});
    await page.reload();
    await page.getByRole("link", { name: "حساب من" }).click();
    assert.match(await dialog.innerText(), /09123456788/);
    assert.match(await dialog.innerText(), /مهمان ونوس/);
    const click = name => dialog.getByRole("button",{name,exact:true}).click();
    if(process.env.ACCOUNT_SCREEN) {
      await page.waitForTimeout(350);
      await page.screenshot({path:process.env.ACCOUNT_SCREEN+"mobile.png"});
    }
    await click("ویرایش پروفایل");
    await dialog.getByLabel("نام",{exact:true}).fill("سارا");
    await click("ذخیره تغییرات");
    await click("آدرس‌های من");
    await click("افزودن آدرس");
    await dialog.getByLabel("نشانی تحویل").fill("خیابان ساری پلاک ۵");
    await click("ذخیره آدرس");
    await dialog.getByText("خیابان ساری پلاک ۵").waitFor();
    await page.setViewportSize({width:1280,height:840});
    await page.reload();
    await page.getByRole("link",{name:"حساب من"}).click();
    await dialog.getByText("سارا ونوس").waitFor();
    if(process.env.ACCOUNT_SCREEN) {
      await page.waitForTimeout(350);
      await dialog.screenshot({path:process.env.ACCOUNT_SCREEN+"desktop.png"});
    }
    await click("آدرس‌های من");
    await dialog.getByText("خیابان ساری پلاک ۵").waitFor();
    await click("بازگشت");
    await click("خروج از حساب");
    await click("تأیید خروج");
    await page.getByRole("link", {name:"ورود", exact:true}).click();
    await phone.fill("09123456788");
    await dialog.getByText("دریافت کد تأیید").click();
    await code.fill("1234");
    await dialog.getByText("تأیید و ادامه").click();
    await dialog.waitFor({ state: "hidden" });
    await page.getByRole("link", { name: "حساب من" }).waitFor();
  } finally { await browser.close(); }
});

test("expired demo code requires resend", async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.clock.install();
    await page.goto(new URL("/login", process.env.VENOUS_PREVIEW_URL ?? "http://localhost:3000").href);
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("شماره موبایل").fill("09123456789");
    await dialog.getByText("دریافت کد تأیید").click();
    await page.clock.fastForward(181000);
    await dialog.getByLabel("کد تأیید").fill("1234");
    await dialog.getByText("تأیید و ادامه").click();
    await dialog.getByText(/اعتبار کد تمام/).waitFor();
    await dialog.getByText("ارسال مجدد کد").click();
    await dialog.getByLabel("کد تأیید").fill("1234");
    await dialog.getByText("تأیید و ادامه").click();
    await dialog.getByLabel("نام", { exact: true }).fill("مهمان");
    await dialog.getByLabel("نام خانوادگی").fill("ونوس");
    await dialog.getByText("ثبت‌نام و ادامه").click();
    await page.getByRole("status").filter({hasText:"09123456789"}).waitFor();
  } finally { await browser.close(); }
});

test("account separates active orders and reorders the last delivered meal", async () => {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"});
    page.setDefaultTimeout(6000);
    await page.addInitScript(()=>{
      const phone="09123456788";
      sessionStorage.setItem("venous:demo-phone",phone);
      sessionStorage.setItem("venous:demo-profile:"+phone,JSON.stringify({firstName:"سارا",lastName:"نعمتی",address:"خیابان ساری"}));
      const meal={method:"pickup",online:false,address:null,note:"",items:[{optionId:"sample",name:"کباب بناب",quantity:2,sizeName:null,priceToman:350000}]};
      sessionStorage.setItem("venous:orders:v1:"+phone,JSON.stringify([
        {...meal,number:234567,created:Date.now(),imageUrl:"/venous/court-tray.webp"},
        {...meal,number:123456,created:Date.now()-86400000,imageUrl:"/venous/bonab.webp"}
      ]));
    });
    await page.goto(process.env.VENOUS_PREVIEW_URL ?? "http://localhost:3000");
    await page.getByRole("link",{name:"حساب من"}).click();
    const dialog=page.getByRole("dialog");
    await dialog.getByText("۲ سفارش").waitFor();
    await dialog.getByText("در انتظار تأیید").waitFor();
    await dialog.getByText("آخرین سفارش").waitFor();
    await dialog.locator("img").evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
    if(process.env.ACCOUNT_SCREEN) await dialog.screenshot({path:process.env.ACCOUNT_SCREEN+"orders.png"});
    await page.setViewportSize({width:320,height:640});
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth));
    await dialog.getByText("سفارش مجدد").click();
    await page.waitForURL("**/cart");
    await page.getByText("کباب بناب",{exact:true}).first().waitFor();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("venous:demo-cart:v1"))[0].quantity),2);
  } finally {await browser.close()}
});
