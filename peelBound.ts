import { buildGraph, localBound, type Edge } from "./graph.ts";

// expects original fragments: every edge counts as 1, merged blocks do not fit
export function peelBound(edges: Edge[]): number {
  const graph = buildGraph(edges);
  const { inDeg, outDeg } = graph;

  const withoutFirst = edges.filter(({ from }) => inDeg[from] > 0);
  const middle = withoutFirst.filter(({ to }) => outDeg[to] > 0);

  const first = withoutFirst.length < edges.length ? 1 : 0;
  const last = middle.length < withoutFirst.length ? 1 : 0;

  return first + localBound(buildGraph(middle), middle.length) + last;
}
