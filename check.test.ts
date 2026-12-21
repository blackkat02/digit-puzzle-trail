import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAnswer } from "./check.ts";

const SAMPLE = ["608017", "248460", "962282", "994725", "177092"];

test("accepts the task example", () => {
  assert.equal(checkAnswer(SAMPLE, "24846080177092"), null);
});

test("rejects a fragment that is not in the file", () => {
  assert.notEqual(checkAnswer(SAMPLE, "24846080187092"), null);
});

test("rejects a fragment used more times than available", () => {
  assert.notEqual(checkAnswer(["120012"], "1200120012"), null);
});

test("accepts two copies when both are available", () => {
  assert.equal(checkAnswer(["120012", "120012"], "1200120012"), null);
});

test("rejects a bad length", () => {
  assert.notEqual(checkAnswer(["123456"], "1234567"), null);
});

test("rejects non-digits", () => {
  // other rules reject this answer too, so check the message
  assert.equal(
    checkAnswer(SAMPLE, "24846080177a09224860"),
    "answer must contain only digits",
  );
});