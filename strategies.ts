import { buildGraph, type Edge } from "./graph.ts";
import { search, type SearchResult } from "./search.ts";
import { mergeForced, mergeLoops, toBlocks, type Block } from "./prepare.ts";

export type Strategy = (edges: Edge[]) => SearchResult;

function solveBlocks(blocks: Block[]): SearchResult {
  const { path, calls } = search(blocks, buildGraph(blocks));
  return { path: path.flatMap((id) => blocks[id].frags), calls };
}

export const strategies = new Map<string, Strategy>([
  ["brute", (edges) => solveBlocks(toBlocks(edges))],
  ["blocks", (edges) => solveBlocks(mergeForced(mergeLoops(toBlocks(edges))))],
]);

export const DEFAULT_STRATEGY = "brute";
