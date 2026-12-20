import { CODE_COUNT, type Graph } from "./graph.ts";
import type { Block } from "./prepare.ts";

// Indexes of unused blocks that can still be reached from the start code.
export function reachable(
  blocks: Block[], graph: Graph, used: Uint8Array, start: number,
): number[] {
  const seen = new Uint8Array(CODE_COUNT); // codes that are already in the queue
  const queue = [start];                   // codes to look at
  const result: number[] = [];             // blocks found

  seen[start] = 1;

  for (const code of queue) {
    for (const id of graph.adj[code]) {
      if (used[id]) continue;

      result.push(id);

      const { to } = blocks[id];
      if (!seen[to]) {
        seen[to] = 1;
        queue.push(to);
      }
    }
  }

  return result;
}

// Inputs minus outputs for every code, counting only the given blocks.
// Negative: extra outputs, positive: extra inputs. The sum is always 1.
export function imbalance(blocks: Block[], ids: number[], start: number): number[] {
  const balance: number[] = Array(CODE_COUNT).fill(0);

  balance[start]++; // the chain is already here: one extra input

  for (const id of ids) {
    const { from, to } = blocks[id];
    balance[from]--;
    balance[to]++;
  }

  return balance;
}
