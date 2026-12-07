/** The four Minor Arcana suits — the tile colours of the board. */
export type Suit = "cups" | "wands" | "swords" | "pentacles";

export const SUITS: readonly Suit[] = ["cups", "wands", "swords", "pentacles"];

/**
 * Special tiles.
 * - `spark` — planted by a match of 4. When cleared, it also clears its
 *   whole row and column.
 * - `wild` — planted by a match of 5+. Counts as every suit.
 */
export type TileKind = "spark" | "wild";

export type Tile = {
  /** Unique for the life of a game, so the view can track tiles. */
  id: number;
  suit: Suit;
  kind?: TileKind;
};

export type Cell = { row: number; col: number };

/**
 * Row-major grid. `null` only appears mid-resolution (a cleared cell
 * waiting for refill); a board at rest is always full.
 */
export type Board = {
  rows: number;
  cols: number;
  tiles: (Tile | null)[];
};

/** A set of connected matched cells (a straight run, or an L/T shape). */
export type MatchGroup = {
  suit: Suit;
  cells: Cell[];
};

/** One wave of a cascade: what matched, what it scored, where it left the board. */
export type CascadeStep = {
  /** 1 for the wave caused by the player's swap, 2+ for chain reactions. */
  depth: number;
  matches: MatchGroup[];
  /** Every cell cleared this wave, including spark blasts. */
  cleared: Cell[];
  /** Special tiles planted this wave. */
  planted: { cell: Cell; tile: Tile }[];
  sparkBlasts: number;
  chips: number;
  mult: number;
  /** chips × mult. */
  score: number;
  /** The settled board after this wave's clear, fall and refill. */
  board: Board;
};
