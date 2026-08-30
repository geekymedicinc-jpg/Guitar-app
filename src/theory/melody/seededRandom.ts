/**
 * A small deterministic PRNG (mulberry32) - NOT cryptographic, just fast and
 * seedable so every generated melody has a reproducible seed: the same seed
 * + the same generation options always produce the exact same phrase. This
 * is what lets "Generate Again" make something new while a stored seed can
 * be replayed later, and what makes the melody generator deterministically
 * testable.
 */
export type Rng = () => number; // returns a float in [0, 1)

export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generate a fresh, non-deterministic seed (used when the user hasn't asked to reproduce a specific phrase). */
export function randomSeed(): number {
  return Math.floor(Math.random() * 0xffffffff);
}

/** Pick an integer in [0, max) using the given rng. */
export function randInt(rng: Rng, max: number): number {
  return Math.floor(rng() * max);
}

/** True with the given probability (0-1). */
export function chance(rng: Rng, probability: number): boolean {
  return rng() < probability;
}

export interface WeightedOption<T> {
  value: T;
  weight: number;
}

/** Weighted random pick. Falls back to the first option if all weights are <= 0. */
export function pickWeighted<T>(rng: Rng, options: WeightedOption<T>[]): T {
  const total = options.reduce((sum, o) => sum + Math.max(0, o.weight), 0);
  if (total <= 0) return options[0].value;
  let r = rng() * total;
  for (const o of options) {
    r -= Math.max(0, o.weight);
    if (r <= 0) return o.value;
  }
  return options[options.length - 1].value;
}

/** Pick a uniformly random element of a non-empty array. */
export function pickOne<T>(rng: Rng, items: T[]): T {
  return items[randInt(rng, items.length)];
}
