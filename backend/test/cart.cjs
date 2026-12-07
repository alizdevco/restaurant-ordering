const assert = require("node:assert/strict");

module.exports = async function testCart(db, base, logs) {
  const { browser, login } = require("./browser.cjs")(base, logs);
  const b = browser(),
    phone = "+989221234568";
  const get = () => b.send("GET", "/cart");
  const put = (quantity, version, status) =>
    b.send("PUT", "/cart/items/tea", { quantity, version }, status);
  const review = (version, extra = {}, status) =>
    b.send("PUT", "/cart/checkout", { version, ...extra }, status);
  const confirm = (r, status) =>
    b.send("POST", "/cart/checkout/confirm", { reviewId: r.reviewId }, status);
  const price = (v) =>
    db.menuOption.update({ where: { id: "tea" }, data: { priceToman: v } });
  const policy = (data) => db.deliveryPolicy.update({ where: { id: 1 }, data });
  const empty = { version: 0, items: [], subtotalToman: 0 };
  const counts = () => Promise.all([db.cart.count(), db.cartLot.count()]);
  const before = await counts();
  const reads = await Promise.all([get(), get()]);
  assert.deepEqual(reads, [empty, empty]);
  assert.deepEqual(await counts(), before);
  assert.deepEqual(b.cartCookieHeaders, []);
  const staleToken = "a".repeat(64);
  b.cookies.set("cart", staleToken);
  assert.deepEqual(await get(), empty);
  for (const [option, quantity, version, status, code] of [
    ["nonexistent", 0, 1, 409, "VERSION_CONFLICT"],
    ["nonexistent", 0, 0, 404, "OPTION_NOT_FOUND"],
    ["water", 1, 0, 409, "OPTION_UNAVAILABLE"],
    ["old-opt", 1, 0, 409, "OPTION_UNAVAILABLE"],
  ]) {
    const result = await b.send("PUT", "/cart/items/" + option, { quantity, version }, status);
    assert.deepEqual(result, status === 409 ? { code, cart: empty } : { code });
  }
  assert.deepEqual(await put(0, 0), empty);
  assert.deepEqual(await counts(), before);
  assert.equal(b.cookies.get("cart"), staleToken);
  assert.deepEqual(b.cartCookieHeaders, []);
  assert.equal(
    (
      await b.send(
        "PUT",
        "/cart/items/nonexistent",
        { quantity: 1, version: 0 },
        404,
      )
    ).code,
    "OPTION_NOT_FOUND",
  );
  await put(-1, 0, 400);
  await price(180);
  assert.equal((await put(1, 0)).version, 1);
  assert.ok(b.cookies.get("cart"));
  assert.notEqual(b.cookies.get("cart"), staleToken);
  assert.equal(b.cartCookieHeaders.length, 1);
  assert.deepEqual(await counts(), before.map((n) => n + 1));
  await price(220);
  let cart = await put(2, 1);
  assert.deepEqual(
    cart.items[0].batches.map((l) => l.priceToman),
    [180, 220],
  );
  assert.equal((await put(5, 1, 409)).cart.version, 2);
  assert.equal((await put(1, 2)).subtotalToman, 180);
  await price(150);
  assert.equal((await get()).subtotalToman, 150);
  await review(3, {}, 401);
  const writes = await Promise.all(
    [2, 3].map((quantity) =>
      fetch(new URL("/cart/items/tea", base), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Cookie: "cart=" + b.cookies.get("cart"),
        },
        body: JSON.stringify({ quantity, version: 3 }),
      }),
    ),
  );
  assert.deepEqual(writes.map((r) => r.status).sort(), [200, 409]);
  await put(1, 4);
  const guestCartToken = b.cookies.get("cart");
  b.cookies.delete("cart");
  const customer = await login(b, phone);
  const validReview = { reviewId: require("node:crypto").randomUUID() };
  const beforeCheckout = await counts();
  const headersBeforeCheckout = b.cartCookieHeaders.length;
  await b.send("PUT", "/cart/checkout", {}, 400);
  assert.deepEqual(await review(1, {}, 409), { code: "VERSION_CONFLICT", cart: empty });
  assert.deepEqual(await review(0, {}, 409), { code: "CART_EMPTY", cart: empty });
  assert.deepEqual(await confirm(validReview, 409), { code: "CART_EMPTY", cart: empty });
  assert.deepEqual(await counts(), beforeCheckout);
  assert.equal(b.cartCookieHeaders.length, headersBeforeCheckout);
  assert.equal(b.cookies.has("cart"), false);
  const anonymous = browser();
  await anonymous.send("PUT", "/cart/checkout", {}, 401);
  await anonymous.send("POST", "/cart/checkout/confirm", {}, 400);
  await anonymous.send("POST", "/cart/checkout/confirm", validReview, 401);
  b.cookies.set("cart", guestCartToken);
  assert.equal((await get()).subtotalToman, 150);
  assert.equal(await db.cart.count({ where: { ownerId: customer.id } }), 1);
  assert.equal(b.cookies.get("cart"), guestCartToken);
  assert.equal((await browser().send("GET", "/cart")).items.length, 0);
  const token = b.cookies.get("cart");
  const guest = browser();
  guest.cookies.set("cart", token);
  await guest.send("GET", "/cart", null, 401);
  const other = browser();
  const another = await login(other, "+989221234569");
  other.cookies.set("cart", token);
  await other.send("GET", "/cart", null, 403);
  await db.user.update({ where: { id: another.id }, data: { role: "staff" } });
  await other.send("PUT", "/cart/checkout", {}, 403);
  await other.send("POST", "/cart/checkout/confirm", {}, 400);
  await other.send("POST", "/cart/checkout/confirm", validReview, 403);
  await other.send("PUT", "/cart/checkout", { version: 3 }, 403);
  await other.send("POST", "/auth/logout", null, 204);
  await db.purchaseProfile.create({
    data: {
      userId: customer.id,
      details: {
        firstName: "مینا",
        lastName: "کریمی",
        paymentMethod: "onReceipt",
      },
    },
  });
  let r = await review(5, { deliveryMethod: "courier" });
  assert.deepEqual(r.missingFields, ["address", "neighborhoodId"]);
  await confirm(r, 409);
  r = await review(r.cart.version, {
    address: "آدرس نمونه",
    neighborhoodId: "central",
  });
  assert.equal(r.ready, true);
  assert.equal(r.totalToman, 30150);
  await policy({ fee: 40000 });
  r = (await confirm(r, 409)).review;
  assert.equal(r.previousFeeToman, 30000);
  assert.equal(r.feeToman, 40000);
  assert.equal((await confirm(r)).confirmed, true);
  const old = r;
  r = await review(r.cart.version, {
    deliveryMethod: "pickup",
    paymentMethod: "online",
  });
  assert.equal(r.details.address, null);
  assert.equal(r.feeToman, 0);
  assert.equal((await confirm(old, 409)).code, "REVIEW_CHANGED");
  await db.neighborhood.update({
    where: { id: "central" },
    data: { covered: false },
  });
  r = await review(r.cart.version, { deliveryMethod: "courier" });
  assert.equal(r.details.address, "آدرس نمونه");
  assert.equal(r.blockers[0].field, "neighborhoodId");
  await db.neighborhood.update({
    where: { id: "central" },
    data: { covered: true },
  });
  await policy({ courier: false });
  assert.equal(
    (await review(r.cart.version)).blockers[0].code,
    "METHOD_CLOSED",
  );
  await policy({ courier: true, manualOpen: false });
  assert.equal((await review(r.cart.version)).deliveryMethods.pickup, false);
  await policy({ manualOpen: null });
  await db.openingHours.deleteMany();
  assert.equal((await review(r.cart.version)).deliveryMethods.pickup, false);
  await policy({ manualOpen: true });
  await db.menuOption.update({
    where: { id: "tea" },
    data: { isAvailable: false },
  });
  r = await review(r.cart.version);
  assert.equal(r.blockers[0].optionId, "tea");
  await put(2, r.cart.version, 409);
  await db.menuOption.update({
    where: { id: "tea" },
    data: { isAvailable: true, priceToman: 230 },
  });
  const expired = new Date(Date.now() - 1800000);
  await db.cartLot.updateMany({
    where: { optionId: "tea" },
    data: { addedAt: expired },
  });
  r = await review(r.cart.version);
  assert.equal(r.cart.items[0].batches[0].needsConfirmation, true);
  const approved = await confirm(r);
  assert.deepEqual(await confirm(approved), approved);
  await price(200);
  const stalePrice = await confirm(approved,409);
  const changedBatch = stalePrice.review.cart.items[0].batches[0];
  assert.equal(changedBatch.previousPriceToman,230);
  assert.equal(changedBatch.priceToman,200);
  assert.equal(changedBatch.needsConfirmation,true);
  await confirm(stalePrice.review);
  assert.equal(
    (await get()).items[0].batches[0].addedAt,
    expired.toISOString(),
  );
  await db.session.updateMany({
    where: { userId: customer.id },
    data: { lastActivity: new Date(0) },
  });
  await b.send("GET", "/cart", null, 401);
  await db.loginCode.update({
    where: { phone },
    data: { issuedAt: new Date(0) },
  });
  await login(b, phone);
  assert.equal(b.cookies.get("cart"), token);
  assert.equal((await get()).subtotalToman, 200);
  await db.menuItem.update({where:{id:"x"},data:{withdrawn:true}});
  const withdrawn = await get();
  assert.equal(withdrawn.items[0].isAvailable,false);
  assert.equal((await put(0,withdrawn.version)).items.length,0);
  await db.menuItem.update({where:{id:"x"},data:{withdrawn:false}});
  const restored = await get();
  const emptyReview = await review(restored.version);
  assert.ok(emptyReview.reviewId);
  assert.deepEqual(emptyReview.blockers, [{ code: "CART_EMPTY" }]);
  await put(1,restored.version);
  await b.send("POST", "/auth/logout", null, 204);
  assert.equal((await get()).items.length, 0);
  await db.loginCode.update({
    where: { phone },
    data: { issuedAt: new Date(0) },
  });
  await login(b, phone);
  assert.equal((await get()).items.length, 0);
  assert.equal((await put(1, 0)).version, 1);
  const beforeLogout = b.cookies.get("cart");
  b.cookies.delete("access");
  b.cookies.delete("refresh");
  const key = require("node:crypto").createHash("sha256").update(beforeLogout).digest("hex");
  assert.equal((await db.cart.findUniqueOrThrow({where:{id:key}})).ownerId, customer.id);
  await b.send("POST", "/auth/logout", null, 204);
  assert.equal(await db.cart.findUnique({where:{id:key}}),null);
  await db.session.deleteMany({where:{userId:customer.id}});
};
