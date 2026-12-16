import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

function main(): void {
  const file = process.argv[2];

  if (!file) {
    console.error("Використання: node solve.ts <file.txt>");
    process.exit(1);
  }

  const text = readFileSync(file, "utf8");

  const fragments = parseFragments(text);
  console.error(`fragments: ${fragments.length}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();

export function parseFragments(text: string): string[] {
  const fragments: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === "") continue;
    if (/^\d{6}$/.test(line)) fragments.push(line);
  }
  return fragments;
}