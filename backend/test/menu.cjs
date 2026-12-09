const assert = require("node:assert/strict");

module.exports = async function checkMenu(db, url) {
  async function get(cookie = "") {
    const response = await fetch(url, { headers: { cookie } });
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.status, 200);
    return response.json();
  }

  assert.deepEqual(await get(), { categories: [] });
  await db.category.createMany({
    data: ["b", "a", "empty", "hidden"].map((id) => ({ id, name: id })),
  });
  await db.menuItem.createMany({
    data: [
      {
        id: "z",
        categoryId: "a",
        name: "Pizza",
        imageUrl: "https://example.test/pizza.jpg",
        additionalImageUrls: [
          "https://example.test/pizza-slice.jpg",
          "https://example.test/pizza-crust.jpg",
        ],
      },
      { id: "x", categoryId: "a", name: "Tea" },
      { id: "y", categoryId: "b", name: "Water" },
      { id: "old", categoryId: "hidden", name: "Old", withdrawn: true },
    ],
  });
  await db.menuOption.createMany({
    data: [
      { id: "s", itemId: "z", sizeName: "small", priceToman: 1 },
      {
        id: "l",
        itemId: "z",
        sizeName: "large",
        priceToman: 20,
        isAvailable: false,
      },
      { id: "tea", itemId: "x", priceToman: 2 },
      { id: "water", itemId: "y", priceToman: 3, isAvailable: false },
      { id: "old-opt", itemId: "old", priceToman: 4 },
    ],
  });
  const result = await get();
  assert.deepEqual(
    result.categories.map((c) => c.id),
    ["a", "b"],
  );
  const [tea, pizza] = result.categories[0].items;
  assert.deepEqual((await db.menuItem.findUnique({ where: { id: "x" } })).additionalImageUrls, []);
  assert.deepEqual((await db.menuItem.findUnique({ where: { id: "z" } })).additionalImageUrls, [
    "https://example.test/pizza-slice.jpg",
    "https://example.test/pizza-crust.jpg",
  ]);
  assert.equal(pizza.imageUrl, "https://example.test/pizza.jpg");
  assert.deepEqual(tea, {
    id: "x",
    name: "Tea",
    description: null,
    imageUrl: null,
    options: [{ id: "tea", sizeName: null, priceToman: 2, isAvailable: true }],
  });
  assert.deepEqual(
    pizza.options.map((o) => [o.id, o.isAvailable, o.priceToman]),
    [
      ["l", false, 20],
      ["s", true, 1],
    ],
  );
  assert.equal(result.categories[1].items[0].options[0].isAvailable, false);
  assert.deepEqual(await get("access=expired"), result);
  await db.menuOption.update({
    where: { id: "s" },
    data: { priceToman: 12, isAvailable: false, position: -1 },
  });
  assert.deepEqual((await get()).categories[0].items[1].options[0], {
    id: "s",
    sizeName: "small",
    priceToman: 12,
    isAvailable: false,
  });
  await assert.rejects(
    db.menuOption.update({ where: { id: "s" }, data: { priceToman: 0 } }),
  );

  // Make menu reads fail in this disposable database, then restore the table.
  await db.$executeRawUnsafe(
    'ALTER TABLE "Category" RENAME TO "UnavailableCategory"',
  );
  try {
    const failure = await fetch(url);
    assert.equal(failure.status, 503);
    assert.equal(failure.headers.get("cache-control"), "no-store");
    assert.deepEqual(await failure.json(), { code: "SERVICE_UNAVAILABLE" });
  } finally {
    await db.$executeRawUnsafe(
      'ALTER TABLE "UnavailableCategory" RENAME TO "Category"',
    );
  }
};
