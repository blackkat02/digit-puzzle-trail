import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chainToString } from "./chain.ts";
import { checkAnswer } from "./check.ts";
import { parseFragments } from "./fragments.ts";
import { parseEdges } from "./graph.ts";
import { strategies } from "./strategies.ts";

export type BenchRow = {
  strategy: string;
  fragments: number;
  digits: number;
  calls: number;
  ms: number;
  check: string;
};

export function bench(fragments: string[], names: string[]): BenchRow[] {
  return names.map((name) => {
    const strategy = strategies.get(name);
    if (!strategy) throw new Error(`Unknown strategy: ${name}`);

    const edges = parseEdges(fragments);
    const start = performance.now();
    const { path, calls } = strategy(edges);
    const ms = Math.round(performance.now() - start);

    const answer = chainToString(fragments, path);
    return {
      strategy: name,
      fragments: path.length,
      digits: answer.length,
      calls,
      ms,
      check: checkAnswer(fragments, answer) ?? "ok",
    };
  });
}

function main(): void {
  const [file, ...chosen] = process.argv.slice(2);
  const known = [...strategies.keys()];

  if (!file) {
    console.error(`Usage: node bench.ts <file.txt> [${known.join("] [")}]`);
    process.exit(1);
  }

  const unknown = chosen.filter((name) => !strategies.has(name));
  if (unknown.length > 0) {
    console.error(`Unknown strategy: ${unknown.join(", ")}. Use: ${known.join(", ")}`);
    process.exit(1);
  }

  let text: string;

  try {
    text = readFileSync(file, "utf8");
  } catch {
    console.error(`Cannot read file: ${file}`);
    process.exit(1);
  }

  const { fragments } = parseFragments(text);

  if (fragments.length === 0) {
    console.error("No valid fragments in file");
    process.exit(1);
  }

  const rows = bench(fragments, chosen.length > 0 ? chosen : known);
  console.table(rows);

  const sameLength = rows.every((row) => row.fragments === rows[0].fragments);
  const allValid = rows.every((row) => row.check === "ok");

  if (!sameLength) console.error("Strategies disagree on the length");
  if (!allValid) console.error("Some answers are not valid");
  if (!sameLength || !allValid) process.exit(1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
