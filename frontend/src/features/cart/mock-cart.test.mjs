import { test } from "node:test";
import assert from "node:assert/strict";
import { cartTotals, setCartItem } from "./mock-cart.ts";

const small = { optionId: "a", name: "کباب", sizeName: "کوچک", priceToman: 200, isAvailable: true };
const large = { ...small, optionId: "b", sizeName: "بزرگ", priceToman: 300 };

test("options stay separate, quantities are absolute and zero removes", () => {
  let items = setCartItem([], small, 1);
  items = setCartItem(items, large, 2);
  items = setCartItem(items, small, 3);
  assert.deepEqual(cartTotals(items), { quantity: 5, subtotalToman: 1200 });
  assert.deepEqual(setCartItem(items, small, 0).map(i => i.optionId), ["b"]);
});

test("reject invalid quantities and unavailable increases, allow removal", () => {
  const items = setCartItem([], small, 999);
  assert.equal(items[0].quantity, 999);
  for (const n of [-1, 0.1, 1000, NaN]) assert.equal(setCartItem(items, small, n), items);
  const closed = { ...small, isAvailable: false };
  assert.deepEqual(setCartItem([], closed, 1), []);
  assert.equal(setCartItem(items, closed, 1)[0].quantity, 1);
  assert.deepEqual(setCartItem(items, closed, 0), []);
});
