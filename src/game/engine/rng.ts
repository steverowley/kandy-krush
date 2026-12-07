/**
 * Seeded random numbers (mulberry32). The whole state is one 32-bit
 * integer, so a game can be saved and resumed exactly, and the same seed
 * always deals the same board.
 */
export type Rng = { state: number };

export function createRng(seed: number): Rng {
  return { state: seed >>> 0 };
}

/** Next float in [0, 1). Advances `rng` in place. */
export function nextFloat(rng: Rng): number {
  rng.state = (rng.state + 0x6d2b79f5) >>> 0;
  let t = rng.state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Uniform integer in [0, max). */
export function nextInt(rng: Rng, max: number): number {
  return Math.floor(nextFloat(rng) * max);
}

export function pick<T>(rng: Rng, items: readonly T[]): T {
  return items[nextInt(rng, items.length)]!;
}
