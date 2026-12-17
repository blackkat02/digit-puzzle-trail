import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFragments } from "./solve.ts";
import { buildGraph, graphStats, localBound, parseEdges } from "./graph.ts";

test("пропускає неправильні рядки", () => {
  const result = parseFragments("123456\nabc\n789012");
  assert.deepEqual(result, { fragments: ["123456", "789012"], skipped: [2] });
});

test("порожній текст дає порожні списки", () => {
  const result = parseFragments("");
  assert.deepEqual(result, { fragments: [], skipped: [] });
});

test("розуміє Windows-рядки, пробіли й порожні рядки", () => {
  const result = parseFragments("123456\r\n\r\n  789012  \r\n");
  assert.deepEqual(result, { fragments: ["123456", "789012"], skipped: [] });
});

test("зберігає нуль на початку фрагмента", () => {
  const result = parseFragments("012345");
  assert.deepEqual(result, { fragments: ["012345"], skipped: [] });
});

test("будує граф для прикладу з умови", () => {
  const graph = buildGraph(parseEdges(["608017", "248460", "962282", "994725", "177092"]));
  assert.deepEqual(graph.adj[60], [0]);
  assert.equal(graph.inDeg[17], 1);
});

test("розрізняє однакові фрагменти за id", () => {
  const graph = buildGraph(parseEdges(["120034", "120034"]));
  assert.deepEqual(graph.adj[12], [0, 1]);
});

function boundOf(fragments: string[]): number {
  return localBound(buildGraph(parseEdges(fragments)), fragments.length);
}

test("стеля для прикладу з умови", () => {
  assert.equal(boundOf(["608017", "248460", "962282", "994725", "177092"]), 3);
});

test("стеля: порожній граф", () => {
  assert.equal(boundOf([]), 0);
});

test("стеля: один фрагмент", () => {
  assert.equal(boundOf(["123456"]), 1);
});

test("стеля: петля", () => {
  assert.equal(boundOf(["171717"]), 1);
});

test("стеля: дві однакові петлі", () => {
  assert.equal(boundOf(["120012", "120012"]), 2);
});

test("стеля: цикл без старту", () => {
  assert.equal(boundOf(["120034", "340056", "560012"]), 3);
});

test("стеля: цикл із відгалуженням", () => {
  assert.equal(boundOf(["120034", "340056", "560012", "340078"]), 4);
});

test("статистика для прикладу з умови", () => {
  const edges = parseEdges(["608017", "248460", "962282", "994725", "177092"]);
  assert.deepEqual(graphStats(edges, buildGraph(edges)), {
    codes: 8, loops: 0, choices: 0, noInput: 3, forced: 2,
  });
});