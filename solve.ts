import { fileURLToPath } from "node:url";

function main(): void {
  const file = process.argv[2];

  if (!file) {
    console.error("Використання: node solve.ts <file.txt>");
    process.exit(1);
  }

  console.log(file);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
