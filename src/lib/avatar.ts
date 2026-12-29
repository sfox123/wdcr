import { personKey } from "./people";

export const MAX_SEED = 0x7fffffff;

/** Everyone starts with a face made from their name, so it never flickers. */
export function defaultSeed(name: string): number {
  let hash = 2166136261;
  for (const char of personKey(name)) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  }
  return (hash >>> 0) & MAX_SEED;
}

/** A steady choice from a list: same seed and part, same answer. */
export function choose<T>(items: readonly T[], seed: number, part: number): T {
  let mixed = Math.imul(seed ^ (part * 0x9e3779b1), 0x85ebca6b);
  mixed ^= mixed >>> 15;
  mixed = Math.imul(mixed, 0xc2b2ae35);
  mixed ^= mixed >>> 13;
  return items[(mixed >>> 0) % items.length];
}
