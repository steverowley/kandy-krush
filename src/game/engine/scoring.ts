/**
 * Chips × Mult scoring. Each cascade wave scores separately:
 *   chips = 10 per cleared cell + 30 per bomb blast
 *   mult  = match-size bonus per group + 1 per wave beyond the first
 *   score = chips × mult
 * Later phases (relics, bosses) will hook in here.
 */
export const CHIPS_PER_CELL = 10;
export const CHIPS_PER_BOMB_BLAST = 30;

export function multForMatchSize(size: number): number {
  if (size >= 6) return 20;
  if (size === 5) return 8;
  if (size === 4) return 4;
  return 2;
}

export function scoreWave(
  clearedCells: number,
  bombBlasts: number,
  groupSizes: number[],
  depth: number,
): { chips: number; mult: number; score: number } {
  const chips =
    clearedCells * CHIPS_PER_CELL + bombBlasts * CHIPS_PER_BOMB_BLAST;
  const mult =
    groupSizes.reduce((sum, n) => sum + multForMatchSize(n), 0) + (depth - 1);
  return { chips, mult, score: chips * mult };
}
