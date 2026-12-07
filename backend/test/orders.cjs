const assert = require("node:assert/strict");
const { setTimeout: delay } = require("node:timers/promises");

module.exports = async function orders(db, base, logs) {
  const { browser, login } = require("./browser.cjs")(base, logs);
  const buyer = browser(), staff = browser(), stranger = browser();
  const phone = "+989301234571";
  const user = await login(buyer, phone);
  const employee = await login(staff, "+989301234572");
  await db.user.update({ where: { id: employee.id }, data: { role: "staff" } });
  await login(stranger, "+989301234573");
  const cart = () => buyer.send("GET", "/cart");
  const checkout = async (extra = {}) => buyer.send("PUT", "/cart/checkout", {
    version: (await cart()).version, ...extra,
  });
  const start = (r, status) => buyer.send("PUT", "/purchases/" + r.reviewId, {}, status);
  const get = r => buyer.send("GET", "/purchases/" + r.reviewId);
  const mock = (r, scenario) => buyer.send("POST", "/purchases/" + r.reviewId + "/mock-payment", { scenario });
  const orderPath = id => "/orders/" + id;
  const cancel = (id, status) => buyer.send("POST", orderPath(id) + "/cancel", {}, status);
  const count = id => db.order.count({ where: { purchaseId: id } });
  async function add() {
    await buyer.send("PUT", "/cart/items/tea", { version: (await cart()).version, quantity: 1 });
  }
  async function eventually(check) {
    for (let i = 0; i < 80; i++) {
      if (await check()) return;
      await delay(100);
    }
    assert.fail("Server worker did not settle the persisted result");
  }

  await add();
  let r = await checkout({ firstName: "مینا", lastName: "کریمی", deliveryMethod: "courier",
    neighborhoodId: "central", address: "آدرس", paymentMethod: "onReceipt" });
  await buyer.send("GET", "/purchases/" + r.reviewId, null, 404);
  await browser().send("PUT", "/purchases/" + r.reviewId, {}, 401);
  await staff.send("PUT", "/purchases/" + r.reviewId, {}, 403);
  await buyer.send("PUT", "/purchases/" + r.reviewId, { totalToman: 1 }, 400);
  const original = r.totalToman;
  await db.menuOption.update({ where: { id: "tea" }, data: { priceToman: 99 } });
  const changed = await start(r, 409);
  assert.equal(changed.code, "REVIEW_CHANGED");
  r = changed.review;
  assert.ok(r.totalToman < original);
  assert.equal(await db.purchase.count({ where: { userId: user.id } }), 0);
  const [a, b] = await Promise.all([start(r), start(r)]);
  assert.deepEqual(a, b);
  assert.equal(a.orderId, (await get(r)).orderId);
  assert.equal(await count(r.reviewId), 1);
  assert.equal((await cart()).items.length, 0);
  assert.equal((await buyer.send("GET", orderPath(a.orderId))).status, "pending");
  assert.equal((await db.purchaseProfile.findUniqueOrThrow({ where: { userId: user.id } })).details.address, "آدرس");
  await stranger.send("GET", orderPath(a.orderId), null, 404);
  await stranger.send("GET", "/purchases/" + r.reviewId, null, 404);
  await buyer.send("POST", orderPath(a.orderId) + "/decision", { decision: "accept" }, 403);
  const changes = await Promise.all([
    fetch(new URL(orderPath(a.orderId) + "/cancel", base), {
      method: "POST", headers: { Cookie: [...buyer.cookies].map(c => c.join("=")).join("; ") },
    }),
    fetch(new URL(orderPath(a.orderId) + "/decision", base), {
      method: "POST", headers: { Cookie: [...staff.cookies].map(c => c.join("=")).join("; "), "Content-Type": "application/json" },
      body: JSON.stringify({ decision: "accept" }),
    }),
  ]);
  assert.deepEqual(changes.map(x => x.status).sort(), [200, 409]);
  assert.equal((await changes.find(x => x.status === 409).json()).code, "ORDER_STATE_CONFLICT");

  await add();
  r = await checkout({ paymentMethod: "online" });
  const pending = await start(r);
  assert.equal(pending.status, "awaitingPayment");
  assert.ok(Math.abs(Date.parse(pending.expiresAt) - Date.now() - 900000) < 4000);
  for (const [method, path, body] of [
    ["PUT", "/cart/items/tea", { quantity: 0, version: r.cart.version }],
    ["PUT", "/cart/checkout", { version: r.cart.version }],
    ["POST", "/cart/checkout/confirm", { reviewId: r.reviewId }],
  ]) assert.deepEqual(await buyer.send(method, path, body, 409), { code: "PAYMENT_IN_PROGRESS", reviewId: r.reviewId });
  await db.purchase.update({ where: { id: r.reviewId }, data: { expiresAt: new Date(0) } });
  assert.equal((await mock(r, "success")).status, "expired");
  assert.equal(await count(r.reviewId), 0);
  const retry = await checkout();
  assert.notEqual(retry.reviewId, r.reviewId);
  assert.deepEqual(retry.details, r.details);
  await start(retry);
  assert.equal((await mock(retry, "abandon")).status, "abandoned");
  r = await checkout();
  await start(r);
  await mock(r, "failure");
  await eventually(async () => (await get(r)).status === "failed");
  assert.equal(await count(r.reviewId), 0);
  assert.equal((await cart()).items.length, 1);

  r = await checkout();
  await start(r);
  await stranger.send("POST", "/purchases/" + r.reviewId + "/mock-payment", { scenario: "success" }, 404);
  assert.equal((await mock(r, "success")).status, "processing");
  assert.equal((await mock(r, "abandon")).status, "processing");
  await db.purchase.update({ where: { id: r.reviewId }, data: { expiresAt: new Date(0) } });
  await db.menuOption.update({ where: { id: "tea" }, data: { isAvailable: false, priceToman: 1 } });
  await db.deliveryPolicy.update({ where: { id: 1 }, data: { manualOpen: false } });
  assert.deepEqual((await cart()).items, r.cart.items);
  await buyer.send("POST", "/auth/logout", null, 204);
  await eventually(async () => (await count(r.reviewId)) === 1);
  await db.loginCode.update({ where: { phone }, data: { issuedAt: new Date(0) } });
  await login(buyer, phone);
  assert.ok((await buyer.send("GET", "/purchases")).some(row => row.id === r.reviewId));
  const paid = await start(r);
  assert.equal(paid.status, "completed");
  assert.equal(paid.receipt.totalToman, r.totalToman);
  assert.equal((await mock(r, "failure")).orderId, paid.orderId);
  const cancelled = await cancel(paid.orderId);
  assert.equal(cancelled.status, "cancelled");
  assert.equal(cancelled.refundStatus, "pending");
  assert.equal(cancelled.refundToman, r.totalToman);
  await eventually(async () => (await buyer.send("GET", orderPath(paid.orderId))).refundStatus === "refunded");
  assert.equal((await cancel(paid.orderId)).refundStatus, "refunded");
  assert.equal((await cart()).items.length, 0);
  await db.menuOption.update({ where: { id: "tea" }, data: { isAvailable: true, priceToman: 200 } });
  await db.deliveryPolicy.update({ where: { id: 1 }, data: { manualOpen: true } });
  await add();
  r = await checkout({ deliveryMethod: "pickup" });
  await start(r);
  await mock(r, "success");
  await eventually(async () => (await count(r.reviewId)) === 1);
  const pickup = await get(r);
  assert.equal(pickup.receipt.feeToman, 0);
  assert.equal(pickup.receipt.details.address, null);
  const rejected = await staff.send("POST", orderPath(pickup.orderId) + "/decision", { decision: "reject", reason: "پایان موجودی" });
  assert.equal(rejected.refundToman, pickup.receipt.totalToman);
  assert.equal(rejected.reason, "پایان موجودی");
  assert.equal((await cancel(pickup.orderId, 409)).order.status, "rejected");
  for (const client of [buyer, staff, stranger]) await client.send("POST", "/auth/logout", null, 204);
};
