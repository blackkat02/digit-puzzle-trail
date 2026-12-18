import type { Edge, Graph } from "./graph.ts";

export type SearchResult = {
  path: number[];   // id фрагментів найдовшого ланцюжка
  calls: number;    // скільки разів викликано take
};

export function search(edges: Edge[], graph: Graph): SearchResult {
  const used = new Uint8Array(edges.length);
  const path: number[] = [];
  let best: number[] = [];
  let calls = 0;

  function take(id: number): void {
    // бачить used, path, best, calls, edges, graph
    calls++;
    used[id] = 1;
    path.push(id);

    if (path.length > best.length) best = [...path];

    const { to } = edges[id];
    for (const nextId of graph.adj[to]) {
      if (!used[nextId]) take(nextId);
    }

    path.pop();
    used[id] = 0;
  }

  for (let id = 0; id < edges.length; id++) take(id);

  return { path: best, calls };
}
