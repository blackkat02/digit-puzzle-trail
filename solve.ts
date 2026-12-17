import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildGraph, localBound, parseEdges } from "./graph.ts";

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