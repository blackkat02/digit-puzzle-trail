export type Graph = {
  adj: number[][];
  inDeg: number[];
  outDeg: number[];
};
export type Edge = { from: number; to: number };

const CODE_COUNT = 100;

export function parseEdges(fragments: string[]): Edge[] {
  return fragments.map((fragment) => ({
    from: Number(fragment.slice(0, 2)),
    to: Number(fragment.slice(-2)),
  }));
}

export function buildGraph(edges: Edge[]): Graph {
  const adj: number[][] = Array.from({ length: CODE_COUNT }, () => []);
  const inDeg: number[] = Array(CODE_COUNT).fill(0);
  const outDeg: number[] = Array(CODE_COUNT).fill(0);

  for (const [i, { from, to }] of edges.entries()) {
    adj[from].push(i);
    outDeg[from]++;
    inDeg[to]++;
  }

  return { adj, inDeg, outDeg };
}

export function localBound(graph: Graph, fragmentsLength: number): number {
  let bound = 0;
  const { inDeg, outDeg } = graph;

  for (let i = 0; i < CODE_COUNT; i++) {
    bound += Math.min(inDeg[i], outDeg[i]);
  }

  return fragmentsLength === bound ? bound : bound + 1;
}
