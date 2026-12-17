import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildGraph, parseEdges } from "./graph.ts";

function main(): void {
  const file = process.argv[2];

  if (!file) {
    console.error("Використання: node solve.ts <file.txt>");
    process.exit(1);
  }

  let text: string;

  try {
    text = readFileSync(file, "utf8");
  } catch {
    console.error(`Не вдалося прочитати файл: ${file}`);
    process.exit(1);
  }

  const { fragments, skipped } = parseFragments(text);
  console.error(`fragments: ${fragments.length}`);

  if (skipped.length > 0) {
    console.error(`Пропущено: ${skipped.length}, рядки: ${skipped.join(", ")}`);
  }

  const edges = parseEdges(fragments);
  const graph = buildGraph(edges);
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