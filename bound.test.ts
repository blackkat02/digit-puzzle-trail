import { test } from "node:test";
import assert from "node:assert/strict";
import { imbalance, reachable } from "./bound.ts";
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

// Only codes where inputs and outputs differ: { code: inputs - outputs }.
function balanceOf(fragments: string[], start: number, ids?: number[]): Record<number, number> {
  const blocks = toBlocks(parseEdges(fragments));
  const balance = imbalance(blocks, ids ?? [...blocks.keys()], start);
  assert.equal(balance.length, 100);

  return Object.fromEntries([...balance.entries()].filter(([, value]) => value !== 0));
}

test("imbalance: fork has an extra output and two dead ends", () => {
  assert.deepEqual(balanceOf(["120034", "340056", "340078"], 12), { 34: -1, 56: 1, 78: 1 });
});

test("imbalance: a simple chain leaves +1 only at its end", () => {
  assert.deepEqual(balanceOf(["240060", "600017", "170092"], 24), { 92: 1 });
});

test("imbalance: a closed cycle ends at the start", () => {
  assert.deepEqual(balanceOf(["100020", "200010"], 10), { 10: 1 });
});

test("imbalance: a loop changes nothing", () => {
  assert.deepEqual(balanceOf(["100020", "200020", "200010"], 10), { 10: 1 });
});

test("imbalance: no blocks, the chain ends where it stands", () => {
  assert.deepEqual(balanceOf([], 10), { 10: 1 });
});

test("imbalance: counts only the given ids", () => {
  // block 2 (34 -> 78) is not in the list
  assert.deepEqual(balanceOf(["120034", "340056", "340078"], 12, [0, 1]), { 56: 1 });
});

test("imbalance: 1 input and 10 outputs", () => {
  const fragments = ["100050"];
  const expected: Record<number, number> = { 50: -9 };
  for (let code = 60; code < 70; code++) {
    fragments.push(`5000${code}`);
    expected[code] = 1;
  }
  assert.deepEqual(balanceOf(fragments, 10), expected);
});
