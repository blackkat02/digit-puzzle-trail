import { test } from "node:test";
import assert from "node:assert/strict";
import { reachable } from "./bound.ts";
import { buildGraph, parseEdges } from "./graph.ts";
import { toBlocks } from "./prepare.ts";

const EXAMPLE = ["608017", "248460", "962492", "994740", "177092"];
const CYCLE = ["120034", "340012", "340056", "700080"];

// Block indexes in ascending order: the order of discovery does not matter.
function reach(fragments: string[], start: number, usedIds: number[] = []): number[] {
  const blocks = toBlocks(parseEdges(fragments));
  const used = new Uint8Array(blocks.length);
  for (const id of usedIds) used[id] = 1;

  return reachable(blocks, buildGraph(blocks), used, start).sort((a, b) => a - b);
}

test("task example: follows blocks through several codes", () => {
  assert.deepEqual(reach(EXAMPLE, 24), [0, 1, 4]);
});

test("code without outputs: nothing", () => {
  assert.deepEqual(reach(EXAMPLE, 92), []);
});

test("used block closes everything behind it", () => {
  assert.deepEqual(reach(EXAMPLE, 24, [1]), []);
});

test("block back to a seen code is kept, separate block is not", () => {
  assert.deepEqual(reach(CYCLE, 12), [0, 1, 2]);
});

test("used block is skipped, the others are kept", () => {
  assert.deepEqual(reach(CYCLE, 34, [2]), [0, 1]);
});

test("loop on the start code is found once", () => {
  assert.deepEqual(reach(["121212"], 12), [0]);
});

test("two ways to one code: its blocks are found once", () => {
  assert.deepEqual(
    reach(["100020", "100030", "200040", "300040", "400050"], 10),
    [0, 1, 2, 3, 4],
  );
});

test("does not change used", () => {
  const blocks = toBlocks(parseEdges(CYCLE));
  const used = new Uint8Array(blocks.length);
  reachable(blocks, buildGraph(blocks), used, 12);
  assert.deepEqual([...used], [0, 0, 0, 0]);
});
