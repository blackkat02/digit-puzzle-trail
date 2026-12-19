import type { Edge } from "./graph.ts";

export type Block = Edge & {
  frags: number[];   // fragment ids inside, in order
  weight: number;    // how many fragments
};

export function toBlocks(edges: Edge[]): Block[] {
  return edges.map(({ from, to }, id) => ({
    from,
    to,
    frags: [id],
    weight: 1,
  }));
}
