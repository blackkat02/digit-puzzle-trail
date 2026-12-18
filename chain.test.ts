import { test } from "node:test";
import assert from "node:assert/strict";
import { chainToString } from "./chain.ts";

const SAMPLE = ["608017", "248460", "962282", "994725", "177092"];

test("склеює приклад з умови: спільні цифри пишуться один раз", () => {
  assert.equal(chainToString(SAMPLE, [1, 0, 4]), "24846080177092");
});

test("порожній шлях дає порожній рядок", () => {
  assert.equal(chainToString([], []), "");
});

test("зберігає нуль на початку ланцюжка", () => {
  assert.equal(chainToString(["012345"], [0]), "012345");
});

test("зберігає нулі на стику фрагментів", () => {
  assert.equal(chainToString(["120000", "000034"], [0, 1]), "1200000034");
});
