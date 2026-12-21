import { test } from "node:test";
import assert from "node:assert/strict";
import { imbalance, minCostFlow, reachable, sortByBound } from "./bound.ts";
import { buildGraph, parseEdges } from "./graph.ts";
import { toBlocks, type Block } from "./prepare.ts";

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

type Weighted = [from: number, to: number, weight: number];

function weightedBlocks(list: Weighted[]): Block[] {
  return list.map(([from, to, weight], id) => ({ from, to, weight, frags: [id] }));
}

// Cost of what has to be left out when the chain starts at the given code.
function costOf(list: Weighted[], start: number): number {
  const blocks = weightedBlocks(list);
  const used = new Uint8Array(blocks.length);
  const ids = reachable(blocks, buildGraph(blocks), used, start);
  return minCostFlow(blocks, ids, imbalance(blocks, ids, start));
}

test("minCostFlow: no blocks, nothing to leave out", () => {
  assert.equal(costOf([], 10), 0);
});

test("minCostFlow: a simple chain costs nothing", () => {
  assert.equal(costOf([[10, 20, 1], [20, 30, 4]], 10), 0);
});

test("minCostFlow: leaves out the lighter branch", () => {
  assert.equal(costOf([[12, 34, 1], [34, 56, 1], [34, 78, 5]], 12), 1);
});

test("minCostFlow: the cost is weight, not the number of blocks", () => {
  assert.equal(costOf([[12, 34, 1], [34, 56, 3], [34, 78, 5]], 12), 3);
});

test("minCostFlow: compares whole branches, not single blocks", () => {
  // 34 -> 78 -> 90 costs 1 + 1, 34 -> 56 costs 3
  assert.equal(costOf([[12, 34, 1], [34, 56, 3], [34, 78, 1], [78, 90, 1]], 12), 2);
});

test("minCostFlow: puts a block back when the first choice was wrong", () => {
  // first 20 -> 10 is left out, but the longest chain needs it:
  // 10 -> 30 -> 20 -> 10 -> 40 = 7 of 12
  const list: Weighted[] = [
    [30, 20, 3], [30, 10, 3], [10, 40, 2], [20, 10, 1], [10, 30, 1], [20, 40, 2],
  ];
  assert.equal(costOf(list, 10), 5);
});

test("minCostFlow: 1 input and 10 outputs, 9 are left out", () => {
  const list: Weighted[] = [[10, 50, 1]];
  for (let code = 60; code < 70; code++) list.push([50, code, 1]);
  assert.equal(costOf(list, 10), 9);
});

test("minCostFlow: does not change the balance", () => {
  const blocks = weightedBlocks([[12, 34, 1], [34, 56, 1], [34, 78, 5]]);
  const balance = imbalance(blocks, [0, 1, 2], 12);
  const copy = [...balance];
  minCostFlow(blocks, [0, 1, 2], balance);
  assert.deepEqual(balance, copy);
});

test("minCostFlow: balance from other blocks is an error, not an endless loop", () => {
  const blocks = weightedBlocks([[12, 34, 1]]);
  const balance: number[] = Array(100).fill(0);
  balance[34] = -1;
  assert.throws(() => minCostFlow(blocks, [0], balance), /do not match/);
});

// Fixed seed: the same sets on every run.
function randomLists(count: number, maxBlocks: number): Weighted[][] {
  let seed = 1;
  const random = (max: number): number => {
    seed = (seed * 48271) % 2147483647;
    return seed % max;
  };

  return Array.from({ length: count }, () => {
    const codes = 3 + random(4);
    return Array.from({ length: 3 + random(maxBlocks - 2) }, (): Weighted => [
      random(codes), random(codes), 1 + random(3),
    ]);
  });
}

test("minCostFlow: what is left is never below the longest chain", () => {
  // plain search from one code, shares nothing with the bound
  const longestFrom = (list: Weighted[], used: boolean[], code: number): number => {
    let longest = 0;
    for (const [id, [from, to, weight]] of list.entries()) {
      if (used[id] || from !== code) continue;
      used[id] = true;
      longest = Math.max(longest, weight + longestFrom(list, used, to));
      used[id] = false;
    }
    return longest;
  };

  for (const list of randomLists(5000, 9)) {
    const blocks = weightedBlocks(list);
    const ids = reachable(blocks, buildGraph(blocks), new Uint8Array(blocks.length), 0);
    const total = ids.reduce((sum, id) => sum + blocks[id].weight, 0);

    assert.ok(total - costOf(list, 0) >= longestFrom(list, [], 0), JSON.stringify(list));
  }
});

test("minCostFlow: the cost is the smallest of all possible choices", () => {
  // here a block is left out, put back and needed again: rare in random sets
  const switchedTwice: Weighted[] = [
    [3, 4, 3], [3, 4, 3], [4, 0, 4], [2, 1, 4], [2, 0, 4], [4, 2, 4], [2, 4, 1], [0, 3, 3], [3, 2, 4],
  ];

  for (const list of [switchedTwice, ...randomLists(1500, 10)]) {
    const blocks = weightedBlocks(list);
    const ids = reachable(blocks, buildGraph(blocks), new Uint8Array(blocks.length), 0);

    // every subset of blocks to keep; valid when no code has extra outputs
    let cheapest = Infinity;
    for (let mask = 0; mask < 2 ** ids.length; mask++) {
      const kept = ids.filter((_, bit) => mask & (1 << bit));
      const cost = ids.reduce((sum, id, bit) => sum + (mask & (1 << bit) ? 0 : blocks[id].weight), 0);
      if (cost >= cheapest) continue;
      if (imbalance(blocks, kept, 0).every((value) => value >= 0)) cheapest = cost;
    }

    assert.equal(costOf(list, 0), cheapest, JSON.stringify(list));
  }
});

const pairs = (blocks: Block[]): string[] => blocks.map(({ from, to }) => `${from}>${to}`);

test("sortByBound: blocks with the highest start bound go first", () => {
  // bounds: 12 -> 6, 34 -> 5, 90 -> 1
  const blocks = weightedBlocks([[90, 91, 1], [12, 34, 1], [34, 56, 1], [34, 78, 5]]);
  assert.deepEqual(pairs(sortByBound(blocks)), ["12>34", "34>56", "34>78", "90>91"]);
});

test("sortByBound: the bound decides, not the weight of the block", () => {
  // 10 -> 20 weighs 1, but 4 can be collected from code 10
  const blocks = weightedBlocks([[50, 60, 3], [10, 20, 1], [20, 30, 3]]);
  assert.deepEqual(pairs(sortByBound(blocks)), ["10>20", "50>60", "20>30"]);
});

test("sortByBound: does not change the input", () => {
  const blocks = weightedBlocks([[90, 91, 1], [12, 34, 1], [34, 56, 1]]);
  const copy = [...blocks];
  sortByBound(blocks);
  assert.deepEqual(blocks, copy);
});

test("sortByBound: no blocks", () => {
  assert.deepEqual(sortByBound([]), []);
});
