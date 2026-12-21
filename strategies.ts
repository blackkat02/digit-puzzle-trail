import { buildGraph, type Edge } from "./graph.ts";
import { search, type SearchResult, type Bound } from "./search.ts";
import { mergeForced, mergeLoops, toBlocks, type Block } from "./prepare.ts";
import { flowBound, sortByBound } from "./bound.ts";

export type Strategy = (edges: Edge[]) => SearchResult;

function solveBlocks(blocks: Block[], useFlow = false): SearchResult {
  const graph = buildGraph(blocks);
  const bound: Bound | undefined = useFlow
    ? (used, code) => flowBound(blocks, graph, used, code)
    : undefined;
    
  const { path, calls } = search(blocks, graph, bound);
  return { path: path.flatMap((id) => blocks[id].frags), calls };
}

export const strategies = new Map<string, Strategy>([
  ["brute", (edges) => solveBlocks(toBlocks(edges))],
  ["blocks", (edges) => solveBlocks(mergeForced(mergeLoops(toBlocks(edges))))],
  ["flow", (edges) => solveBlocks(mergeForced(mergeLoops(toBlocks(edges))), true)],
  ["sorted", (edges) => solveBlocks(sortByBound(mergeForced(mergeLoops(toBlocks(edges)))), true)],
]);

export const DEFAULT_STRATEGY = "sorted";
