import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseFragments } from "./fragments.ts";
import { parseEdges, type Edge } from "./graph.ts";
import { strategies } from "./strategies.ts";

function runAll(edges: Edge[]): Map<string, number[]> {
  const paths = new Map<string, number[]>();
  for (const [name, strategy] of strategies) {
    // every strategy gets its own copy: merging changes blocks in place
    paths.set(name, strategy(edges.map((edge) => ({ ...edge }))).path);
  }
  return paths;
}

// Each fragment once, and every neighbouring pair joins.
function isChain(edges: Edge[], path: number[]): boolean {
  if (new Set(path).size !== path.length) return false;
  for (let i = 1; i < path.length; i++) {
    if (edges[path[i - 1]].to !== edges[path[i]].from) return false;
  }
  return true;
}

test("flow strategy is registered", () => {
  assert.ok(strategies.has("flow"));
});

test("all strategies find a chain of the same length on generated sets", () => {
  let seed = 1;
  // fixed seed: the same sets on every run
  const random = (max: number): number => {
    seed = (seed * 48271) % 2147483647;
    return seed % max;
  };

  for (let i = 0; i < 3000; i++) {
    const codes = 3 + random(5);
    const edges: Edge[] = Array.from({ length: 1 + random(11) }, () => ({
      from: random(codes),
      to: random(codes),
    }));
    const paths = runAll(edges);
    const longest = paths.get("brute")!.length;

    for (const [name, path] of paths) {
      assert.equal(path.length, longest, `${name}: ${JSON.stringify(edges)}`);
      assert.ok(isChain(edges, path), `${name}: ${JSON.stringify(edges)}`);
    }
  }
});

test("source.txt: flow finds 67 fragments with far fewer calls", () => {
  const text = readFileSync(new URL("./data/source.txt", import.meta.url), "utf8");
  const edges = parseEdges(parseFragments(text).fragments);
  const { path, calls } = strategies.get("flow")!(edges);

  assert.equal(path.length, 67);
  assert.ok(isChain(edges, path));
  // blocks without the bound: 156 024 654 calls
  assert.equal(calls, 109924);
});

test("source.txt: sorted starts need fewer calls than flow", () => {
  const text = readFileSync(new URL("./data/source.txt", import.meta.url), "utf8");
  const edges = parseEdges(parseFragments(text).fragments);
  const { path, calls } = strategies.get("sorted")!(edges);

  assert.equal(path.length, 67);
  assert.ok(isChain(edges, path));
  // flow in file order: 109 924 calls
  assert.equal(calls, 50481);
});
