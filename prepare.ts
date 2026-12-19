import { type Edge, CODE_COUNT } from "./graph.ts";

export type Block = Edge & {
  frags: number[];   // fragment ids inside, in order
  weight: number;    // how many fragments
};

export function toBlocks(edges: Edge[]): Block[] {
  return edges.map(({ from, to }, id) => ({
    from,
    to,
    frags: [id],
    weight: 1,
  }));
}

export function mergeLoops(input: Block[]): Block[] {
  const loopAt: (Block | undefined)[] = Array(CODE_COUNT).fill(undefined);
  const result: Block[] = [];

  for (const b of input) {
    const block = { ...b, frags: [...b.frags] };

    if (block.from !== block.to) {
      result.push(block);
      continue;
    }

    const known = loopAt[block.from];

    if (known) {
      known.frags.push(...block.frags);
      known.weight += block.weight;
    } else {
      loopAt[block.from] = block;
      result.push(block);
    }
  }

  return result;
}

export function mergeForced(input: Block[]): Block[] {
  const blocks = input.map((b) => ({ ...b, frags: [...b.frags] }));
  const incoming: Block[][] = Array.from({ length: CODE_COUNT }, () => []);
  const outgoing: Block[][] = Array.from({ length: CODE_COUNT }, () => []);

  for (const block of blocks) {
    incoming[block.to].push(block);
    outgoing[block.from].push(block);
  }

  const dead = new Set<Block>();

  for (let code = 0; code < CODE_COUNT; code++) {
    if (incoming[code].length !== 1 || outgoing[code].length !== 1) continue;

    const e = incoming[code][0];
    const f = outgoing[code][0];
    if (e === f) continue;

    e.frags.push(...f.frags);
    e.to = f.to;
    e.weight += f.weight;
    dead.add(f);

    const list = incoming[f.to];
    list[list.indexOf(f)] = e;
  }

  const result: Block[] = [];
  for (const block of blocks) {
    if (!dead.has(block)) result.push(block);
  }

  return result;
}