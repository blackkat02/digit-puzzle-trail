import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEdges } from "./graph.ts";
import { mergeForced, mergeLoops, toBlocks } from "./prepare.ts";

test("each fragment becomes a block of weight 1", () => {
  assert.deepEqual(toBlocks(parseEdges(["120034", "340056"])), [
    { from: 12, to: 34, frags: [0], weight: 1 },
    { from: 34, to: 56, frags: [1], weight: 1 },
  ]);
});

test("weight equals the number of fragments inside", () => {
  for (const block of toBlocks(parseEdges(["120034", "340056", "560012"]))) {
    assert.equal(block.weight, block.frags.length);
  }
});

test("merges all loops on the same code into one block", () => {
  const blocks = toBlocks(parseEdges(["120012", "125512", "127712"]));
  assert.deepEqual(mergeLoops(blocks), [
    { from: 12, to: 12, frags: [0, 1, 2], weight: 3 },
  ]);
});

test("keeps blocks that are not loops", () => {
  const blocks = toBlocks(parseEdges(["120034", "340056"]));
  assert.deepEqual(mergeLoops(blocks), blocks);
});

test("does not merge loops on different codes", () => {
  const blocks = toBlocks(parseEdges(["120012", "370037"]));
  assert.equal(mergeLoops(blocks).length, 2);
});

test("keeps every fragment id exactly once", () => {
  const blocks = toBlocks(parseEdges(["100050", "500050", "500150", "500060"]));
  const ids = mergeLoops(blocks).flatMap((b) => b.frags).sort((a, b) => a - b);
  assert.deepEqual(ids, [0, 1, 2, 3]);
});

test("joins a forced chain in either code order", () => {
  const blocks = toBlocks(parseEdges(["100020", "200030", "300040"]));
  assert.deepEqual(mergeForced(blocks), [
    { from: 10, to: 40, frags: [0, 1, 2], weight: 3 },
  ]);
});

test("a cycle of forced codes becomes one loop", () => {
  const [loop, ...rest] = mergeForced(toBlocks(parseEdges(["120034", "340056", "560012"])));
  assert.equal(rest.length, 0);
  assert.equal(loop.from, loop.to);
  assert.equal(loop.weight, 3);
});

test("mergeForced keeps every fragment id exactly once", () => {
  const blocks = toBlocks(parseEdges(["100020", "200030", "300040", "300050"]));
  const ids = mergeForced(blocks).flatMap((b) => b.frags).sort((a, b) => a - b);
  assert.deepEqual(ids, [0, 1, 2, 3]);
});