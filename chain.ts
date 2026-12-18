export function chainToString(fragments: string[], path: number[]): string {
  let chain = "";

  for (const id of path) {
    if (!chain) {
      chain = fragments[id];
    } else {
      chain += fragments[id].slice(2);
    }
  }

  return chain;
}