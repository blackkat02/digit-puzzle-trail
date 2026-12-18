import { test } from "node:test";
import assert from "node:assert/strict";
import { buildGraph, parseEdges, type Edge } from "./graph.ts";
import { search, type SearchResult } from "./search.ts";

// Хелпер: фрагменти → результат пошуку (як boundOf для стелі).
function run(fragments: string[]): SearchResult {
  const edges = parseEdges(fragments);
  return search(edges, buildGraph(edges));
}

// Чи є path коректним ланцюжком: кожен id один раз, сусіди стикуються.
function isChain(edges: Edge[], path: number[]): boolean {
  if (new Set(path).size !== path.length) return false;
  for (let i = 1; i < path.length; i++) {
    if (edges[path[i - 1]].to !== edges[path[i]].from) return false;
  }
  return true;
}

const SAMPLE = ["608017", "248460", "962282", "994725", "177092"];
const CYCLE = ["120034", "340056", "560012"];

test("приклад з умови: 3 фрагменти, 8 викликів", () => {
  const r = run(SAMPLE);
  assert.equal(r.path.length, 3);
  assert.equal(r.calls, 8);
});

test("порожній вхід: порожній шлях, 0 викликів", () => {
  const r = run([]);
  assert.deepEqual(r.path, []);
  assert.equal(r.calls, 0);
});

test("один фрагмент", () => {
  assert.equal(run(["123456"]).path.length, 1);
});

test("однакові фрагменти, що не стикуються, беруться по одному", () => {
  assert.equal(run(["120034", "120034"]).path.length, 1);
});

test("дві однакові петлі беруться обидві", () => {
  assert.equal(run(["120012", "120012"]).path.length, 2);
});

test("цикл з 3: кожен фрагмент раз, 9 викликів", () => {
  const r = run(CYCLE);
  assert.equal(r.path.length, 3);
  assert.equal(r.calls, 9);
});

test("цикл + відгалуження: обходить цикл і виходить у гілку", () => {
  assert.equal(run([...CYCLE, "340078"]).path.length, 4);
});

test("знайдений шлях — коректний ланцюжок", () => {
  for (const fragments of [SAMPLE, CYCLE, [...CYCLE, "340078"]]) {
    const edges = parseEdges(fragments);
    const { path } = search(edges, buildGraph(edges));
    assert.ok(isChain(edges, path), `не ланцюжок: ${path}`);
  }
});
