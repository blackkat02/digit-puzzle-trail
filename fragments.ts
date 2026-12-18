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
