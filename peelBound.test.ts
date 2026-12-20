import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseFragments } from "./fragments.ts";
import { parseEdges, type Edge } from "./graph.ts";
import { peelBound } from "./peelBound.ts";
import { strategies } from "./strategies.ts";

function boundOf(...fragments: string[]): number {
  return peelBound(parseEdges(fragments));
}

test("no fragments: 0", () => {
  assert.equal(boundOf(), 0);
});

test("one fragment: 1", () => {
  assert.equal(boundOf("100011"), 1);
});

test("separate fragments: only one can be used", () => {
  assert.equal(boundOf("100011", "200021", "300031"), 1);
});

test("several fragments into one dead end: 1", () => {
  assert.equal(boundOf("100050", "110050", "120050"), 1);
});

test("cycle without dead ends: nothing is added", () => {
  assert.equal(boundOf("100020", "200010"), 2);
});

test("only first fragments before a cycle: adds 1, not 2", () => {
  assert.equal(boundOf("100050", "110050", "120050", "500060", "600050"), 3);
});

test("10 inputs and 10 outputs of one code: 2", () => {
  const edges: Edge[] = [];
  for (let i = 0; i < 10; i++) {
    edges.push({ from: i, to: 50 }, { from: 50, to: 60 + i });
  }
  assert.equal(peelBound(edges), 2);
});

test("a joint between a dead end and the middle is not lost", () => {
  // longest chain: 20 -> 40 -> 10 -> 30
  assert.equal(boundOf("200040", "200010", "400010", "400030", "100030"), 3);
});

test("bound may be higher than the longest chain, but never lower", () => {
  // longest chain: 10 -> 50 -> 60 -> 70 = 3, bound = 1 + 2 + 1 = 4
  assert.equal(boundOf("100050", "110050", "500060", "600050", "600070"), 4);
});

test("last is not added when there are no last fragments", () => {
  // longest chain: 10 -> 50 -> 60 -> 50 -> 60
  assert.equal(
    boundOf("100050", "110050", "120050", "500060", "500160", "500260", "600050"),
    4,
  );
});

test("first is not added when there are no first fragments", () => {
  // longest chain: 60 -> 50 -> 60 -> 50 -> 10
  assert.equal(
    boundOf("500010", "500011", "500012", "600050", "600150", "600250", "500060"),
    4,
  );
});

test("source.txt: 86", () => {
  const text = readFileSync(new URL("./data/source.txt", import.meta.url), "utf8");
  assert.equal(peelBound(parseEdges(parseFragments(text).fragments)), 86);
});

test("never below the longest chain on generated sets", () => {
  const brute = strategies.get("brute")!;
  let seed = 1;
  // fixed seed: the same sets on every run
  const random = (max: number): number => {
    seed = (seed * 48271) % 2147483647;
    return seed % max;
  };

  for (let i = 0; i < 2000; i++) {
    const codes = 2 + random(7);
    const edges: Edge[] = Array.from({ length: 1 + random(10) }, () => ({
      from: random(codes),
      to: random(codes),
    }));
    const longest = brute(edges).path.length;
    assert.ok(peelBound(edges) >= longest, JSON.stringify(edges));
  }
});
