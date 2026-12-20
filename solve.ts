import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildGraph, graphStats, localBound, parseEdges } from "./graph.ts";
import { chainToString } from "./chain.ts";
import { parseFragments } from "./fragments.ts";
import { checkAnswer } from "./check.ts";
import { DEFAULT_STRATEGY, strategies } from "./strategies.ts";
import { peelBound } from "./peelBound.ts";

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
  console.error(`peel bound: ${peelBound(edges)}`);

  const name = process.argv[3] ?? DEFAULT_STRATEGY;
  const strategy = strategies.get(name);

  if (!strategy) {
    console.error(`Unknown strategy: ${name}. Use: ${[...strategies.keys()].join(", ")}`);
    process.exit(1);
  }

  const stats = graphStats(edges, graph);
  console.error(`codes: ${stats.codes}, loops: ${stats.loops}, choices: ${stats.choices}, noInput: ${stats.noInput}, forced: ${stats.forced}`);

  const start = performance.now();
  const { path, calls } = strategy(edges);
  const ms = Math.round(performance.now() - start);

  const answer = chainToString(fragments, path);
  console.error(`path: ${path.length} fragments, ${answer.length} digits`);
  console.error(`search: ${calls} calls, ${ms} ms`);

  const error = checkAnswer(fragments, answer);
  if (error !== null) {
    console.error(`answer check failed: ${error}`);
    process.exit(1);
  }

  console.log(answer);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
