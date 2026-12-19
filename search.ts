import type { Graph } from "./graph.ts";
import type { Block } from "./prepare.ts";

export type SearchResult = {
  path: number[];   // fragment ids of the longest chain
  calls: number;    // how many times take was called
};

export function search(edges: Block[], graph: Graph): SearchResult {
  const used = new Uint8Array(edges.length);
  const path: number[] = [];
  let best: number[] = [];
  let calls = 0;
  let len = 0;
  let bestLen = 0;

  function take(id: number): void {
    calls++;
    used[id] = 1;
    path.push(id);
    len += edges[id].weight;

    if (len > bestLen) {
      bestLen = len;
      best = [...path];
    }

    const { to } = edges[id];
    for (const nextId of graph.adj[to]) {
      if (!used[nextId]) take(nextId);
    }

    path.pop();
    len -= edges[id].weight;
    used[id] = 0;
  }

  for (let id = 0; id < edges.length; id++) take(id);

  return { path: best, calls };
}
