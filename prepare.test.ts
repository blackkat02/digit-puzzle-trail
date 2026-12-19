import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEdges } from "./graph.ts";
import { toBlocks } from "./prepare.ts";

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

