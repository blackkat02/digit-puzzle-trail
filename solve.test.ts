import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFragments } from "./solve.ts";

test("пропускає неправильні рядки", () => {
  const result = parseFragments("123456\nabc\n789012");
  assert.deepEqual(result, { fragments: ["123456", "789012"], skipped: [2] });
});

test("порожній текст дає порожні списки", () => {
  const result = parseFragments("");
  assert.deepEqual(result, { fragments: [], skipped: [] });
});

test("розуміє Windows-рядки, пробіли й порожні рядки", () => {
  const result = parseFragments("123456\r\n\r\n  789012  \r\n");
  assert.deepEqual(result, { fragments: ["123456", "789012"], skipped: [] });
});

test("зберігає нуль на початку фрагмента", () => {
  const result = parseFragments("012345");
  assert.deepEqual(result, { fragments: ["012345"], skipped: [] });
});
