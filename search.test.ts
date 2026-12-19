import { test } from "node:test";
import assert from "node:assert/strict";
import { buildGraph, parseEdges, type Edge } from "./graph.ts";
import { search, type SearchResult } from "./search.ts";
import { toBlocks } from "./prepare.ts";

function run(fragments: string[]): SearchResult {
  const edges = toBlocks(parseEdges(fragments));
  return search(edges, buildGraph(edges));
}

// A valid chain uses each id at most once, and every neighbouring pair joins.
function isChain(edges: Edge[], path: number[]): boolean {
  if (new Set(path).size !== path.length) return false;
  for (let i = 1; i < path.length; i++) {
    if (edges[path[i - 1]].to !== edges[path[i]].from) return false;
  }
  return true;
}

const SAMPLE = ["608017", "248460", "962282", "994725", "177092"];
const CYCLE = ["120034", "340056", "560012"];

test("task example: 3 fragments, 8 calls", () => {
  const r = run(SAMPLE);
  assert.equal(r.path.length, 3);
  assert.equal(r.calls, 8);
});

test("empty input: empty path, 0 calls", () => {
  const r = run([]);
  assert.deepEqual(r.path, []);
  assert.equal(r.calls, 0);
});

test("single fragment", () => {
  assert.equal(run(["123456"]).path.length, 1);
});

test("duplicates that do not join: only one is used", () => {
  assert.equal(run(["120034", "120034"]).path.length, 1);
});

test("two identical loops are both used", () => {
  assert.equal(run(["120012", "120012"]).path.length, 2);
});

test("cycle of 3: each fragment once, 9 calls", () => {
  const r = run(CYCLE);
  assert.equal(r.path.length, 3);
  assert.equal(r.calls, 9);
});

test("cycle with a branch: goes around the cycle, then takes the branch", () => {
  assert.equal(run([...CYCLE, "340078"]).path.length, 4);
});

test("the path found is a valid chain", () => {
  for (const fragments of [SAMPLE, CYCLE, [...CYCLE, "340078"]]) {
    const edges = parseEdges(fragments);
    const blocks = toBlocks(edges);
    const { path } = search(blocks, buildGraph(blocks));
    assert.ok(isChain(edges, path), `not a chain: ${path}`);
  }
});

test("compares total weight, not the number of blocks", () => {
  const blocks = [
    { from: 1, to: 2, frags: [0], weight: 1 },
    { from: 2, to: 3, frags: [1], weight: 1 },
    { from: 5, to: 6, frags: [2, 3, 4], weight: 3 },
  ];
  assert.deepEqual(search(blocks, buildGraph(blocks)).path, [2]);
});
