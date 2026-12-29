import { personKey } from "./people";

export const MAX_SEED = 0xffffffff;
/** Seeds from here up use the male faces; lower ones keep the first set. */
const MALE = 0x80000000;

export const isMale = (seed: number) => seed >= MALE;

/** Hair styles by their place in the list in `avatar.tsx`. */
const firstStyles = [0, 1, 2, 3, 4, 5];
const femaleStyles = [1, 2, 3];
const maleStyles = [0, 4, 6, 7, 8, 9, 10];

export const hairStyle = (seed: number) =>
  choose(isMale(seed) ? maleStyles : firstStyles, seed, 4);

export function randomSeed(kind: "male" | "female"): number {
  for (;;) {
    const seed = Math.floor(Math.random() * MALE);
    if (kind === "male") return seed + MALE;
    if (femaleStyles.includes(hairStyle(seed))) return seed;
  }
}

/** Everyone starts with a male face made from their name, always the same. */
export function defaultSeed(name: string): number {
  let hash = 2166136261;
  for (const char of personKey(name)) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  }
  return (hash | MALE) >>> 0;
}

/** A steady choice from a list: same seed and part, same answer. */
export function choose<T>(items: readonly T[], seed: number, part: number): T {
  let mixed = Math.imul(seed ^ (part * 0x9e3779b1), 0x85ebca6b);
  mixed ^= mixed >>> 15;
  mixed = Math.imul(mixed, 0xc2b2ae35);
  mixed ^= mixed >>> 13;
  return items[(mixed >>> 0) % items.length];
}
