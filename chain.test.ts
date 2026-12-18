import { test } from "node:test";
import assert from "node:assert/strict";
import { chainToString } from "./chain.ts";

const SAMPLE = ["608017", "248460", "962282", "994725", "177092"];

test("joins the task example: shared digits are written once", () => {
  assert.equal(chainToString(SAMPLE, [1, 0, 4]), "24846080177092");
});

test("empty path gives an empty string", () => {
  assert.equal(chainToString([], []), "");
});

test("keeps a leading zero", () => {
  assert.equal(chainToString(["012345"], [0]), "012345");
});

test("keeps zeros where fragments join", () => {
  assert.equal(chainToString(["120000", "000034"], [0, 1]), "1200000034");
});
