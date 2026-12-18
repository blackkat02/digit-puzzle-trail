import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFragments } from "./fragments.ts";

test("parses valid fragments", () => {
  const { fragments, skipped } = parseFragments("123456\n789012\n345678");
  assert.deepEqual(fragments, ["123456", "789012", "345678"]);
  assert.deepEqual(skipped, []);
});

test("skips invalid fragments", () => {
  const { fragments, skipped } = parseFragments("123456\ninvalid\n345678");
  assert.deepEqual(fragments, ["123456", "345678"]);
  assert.deepEqual(skipped, [2]);
});

test("empty text gives empty lists", () => {
  const result = parseFragments("");
  assert.deepEqual(result, { fragments: [], skipped: [] });
});

test("handles Windows line endings, spaces and blank lines", () => {
  const result = parseFragments("123456\r\n\r\n  789012  \r\n");
  assert.deepEqual(result, { fragments: ["123456", "789012"], skipped: [] });
});

test("keeps a leading zero in a fragment", () => {
  const result = parseFragments("012345");
  assert.deepEqual(result, { fragments: ["012345"], skipped: [] });
});
