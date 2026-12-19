export type Graph = {
  adj: number[][];
  inDeg: number[];
  outDeg: number[];
};
export type Edge = {
  from: number;
  to: number
};
export type GraphStats = {
  codes: number;    // codes with at least one input or output
  loops: number;    // fragments where from === to
  choices: number;  // codes with 2 or more outputs
  noInput: number;  // codes with outputs but no inputs
  forced: number;   // codes with exactly 1 input and 1 output
};

export const CODE_COUNT = 100;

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

export function graphStats(edges: Edge[], graph: Graph): GraphStats {
  let codes = 0;
  let loops = 0;
  let choices = 0;
  let noInput = 0;
  let forced = 0;
  const { inDeg, outDeg } = graph;

  for (let i = 0; i < CODE_COUNT; i++) {
    if (inDeg[i] > 0 || outDeg[i] > 0) codes++;
    if (inDeg[i] === 0 && outDeg[i] > 0) noInput++;
    if (inDeg[i] === 1 && outDeg[i] === 1) forced++;
    if (outDeg[i] >= 2) choices++;
  }

  for (const { from, to } of edges) {
    if (from === to) loops++;
  }
  
  return { codes, loops, choices, noInput, forced };
}