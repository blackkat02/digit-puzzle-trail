import { buildGraph, CODE_COUNT, parseEdges, type Graph } from "./graph.ts";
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

// Smallest total weight of blocks to leave out so that every code balances
// and only one +1 remains: the end of the chain.
// Connectivity is not checked, so the rest may be more than one chain can take:
// that is why the result gives an upper bound, not the answer.
// Nothing is removed for real, the search never sees this choice.
export function minCostFlow(blocks: Block[], ids: number[], startBalance: number[]): number {
  const balance = [...startBalance];
  const removed = new Uint8Array(blocks.length);
  let cost = 0;

  while (balance.some((value) => value < 0)) {
    // 1. cheapest way from any code with extra outputs to every other code
    const distance: number[] = balance.map((value) => (value < 0 ? 0 : Infinity));
    const cameBy: number[] = Array(CODE_COUNT).fill(-1); // last block on the way to a code
    let improved = true;

    while (improved) {
      improved = false;

      for (const id of ids) {
        const { from, to, weight } = blocks[id];

        if (!removed[id] && distance[from] + weight < distance[to]) {
          // leave the block out
          distance[to] = distance[from] + weight;
          cameBy[to] = id;
          improved = true;
        } else if (removed[id] && distance[to] - weight < distance[from]) {
          // change the mind: go backwards and put the block back
          distance[from] = distance[to] - weight;
          cameBy[from] = id;
          improved = true;
        }
      }
    }

    // 2. the nearest code with extra inputs
    let end = -1;
    for (let code = 0; code < CODE_COUNT; code++) {
      if (balance[code] <= 0 || distance[code] === Infinity) continue;
      if (end === -1 || distance[code] < distance[end]) end = code;
    }
    if (end === -1) throw new Error("minCostFlow: blocks and balance do not match");

    cost += distance[end];
    balance[end]--;

    // 3. walk back to the beginning of the way and switch every block on it
    let code = end;
    while (cameBy[code] !== -1) {
      const id = cameBy[code];
      code = removed[id] ? blocks[id].to : blocks[id].from;
      removed[id] = removed[id] ? 0 : 1;
    }
    balance[code]++;
  }

  return cost;
}

// Upper bound on the weight that can still be added from the start code.
export function flowBound(
  blocks: Block[], graph: Graph, used: Uint8Array, start: number,
): number {
  const ids = reachable(blocks, graph, used, start);
  const balance = imbalance(blocks, ids, start);
  const cost = minCostFlow(blocks, ids, balance);

  let total = 0;
  for (const id of ids) {
    total += blocks[id].weight;
  }

  return total - cost;
}

export function sortByBound(blocks: Block[]): Block[] {
  const graph = buildGraph(blocks);
  const used = new Uint8Array(blocks.length);

  const ceils: number[] = [];
  for (let code = 0; code < CODE_COUNT; code++) {
    ceils.push(flowBound(blocks, graph, used, code));
  }

  return [...blocks].sort((a, b) => ceils[b.from] - ceils[a.from]);
}