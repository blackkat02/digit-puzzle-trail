import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export function checkAnswer(fragments: string[], answer: string): string | null {
  if (!/^\d+$/.test(answer)) return "answer must contain only digits";
  if (((answer.length - 6) % 4) !== 0 || (answer.length < 6)) return "answer must have a valid length";

  const left = new Map<string, number>();

  for (const fragment of fragments) {
    left.set(fragment, (left.get(fragment) ?? 0) + 1);
  }

  for (let pos = 0; pos + 6 <= answer.length; pos += 4) {
    const piece = answer.slice(pos, pos + 6);

    const remaining = left.get(piece);
    if (remaining === undefined || remaining === 0) return "answer contains invalid fragment";

    left.set(piece, remaining - 1);
  }

  return null;
}

function main(): void {
  const fragmentsFile = process.argv[2];
  const answerFile = process.argv[3];

  if (!fragmentsFile || !answerFile) {
    console.error("Usage: node check.ts <fragments.txt> <answer.txt>");
    process.exit(1);
  }

  let fragmentsText: string;
  let answerText: string;

  try {
    fragmentsText = readFileSync(fragmentsFile, "utf8");
    answerText = readFileSync(answerFile, "utf8");
  } catch (error) {
    console.error(`Cannot read file: ${(error as Error).message}`);
    process.exit(1);
  }

  const fragments = fragmentsText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^\d{6}$/.test(line));
  const answer = answerText.trim();

  const error = checkAnswer(fragments, answer);
  if (error !== null) {
    console.error(`❌ ${error}`);
    process.exit(1);
  }

  const count = (answer.length - 2) / 4;
  console.log(`✅ ${count} fragments, ${answer.length} digits`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();