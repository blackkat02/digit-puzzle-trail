import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildGraph, graphStats, localBound, parseEdges } from "./graph.ts";
import { chainToString } from "./chain.ts";
import { search } from "./search.ts";

function main(): void {
  const file = process.argv[2];

  if (!file) {
    console.error("Usage: node solve.ts <file.txt>");
    process.exit(1);
  }

  let text: string;

  try {
    text = readFileSync(file, "utf8");
  } catch {
    console.error(`Cannot read file: ${file}`);
    process.exit(1);
  }

  const { fragments, skipped } = parseFragments(text);
  console.error(`fragments: ${fragments.length}`);

  if (skipped.length > 0) {
    console.error(`skipped: ${skipped.length}, lines: ${skipped.join(", ")}`);
  }

  if (fragments.length === 0) {
    console.error("No valid fragments in file");
    process.exit(1);
  }

  const edges = parseEdges(fragments);

  const graph = buildGraph(edges);

  const bound = localBound(graph, fragments.length);
  console.error(`local bound: ${bound}`);

  const stats = graphStats(edges, graph);
  console.error(`codes: ${stats.codes}, loops: ${stats.loops}, choices: ${stats.choices}, noInput: ${stats.noInput}, forced: ${stats.forced}`);

  const start = performance.now();
  const { path, calls } = search(edges, graph);
  const ms = Math.round(performance.now() - start);

  const answer = chainToString(fragments, path);
  console.error(`path: ${path.length} fragments, ${answer.length} digits`);
  console.error(`search: ${calls} calls, ${ms} ms`);
  console.log(answer);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();

export function parseFragments(text: string): { fragments: string[]; skipped: number[] } {
  const fragments: string[] = [];
  const skipped: number[] = [];

  for (const [i, raw] of text.split(/\r?\n/).entries()) {
    const line = raw.trim();
    if (line === "") continue;
    if (/^\d{6}$/.test(line)) fragments.push(line);
    else skipped.push(i + 1);
  }

  return { fragments, skipped };
}

