import { describe, expect, it } from "vitest";
import { swapTiles } from "./board";
import { findMatches, findValidMoves, hasMatch } from "./match";
import { createRng, nextFloat, pick } from "./rng";
import { SUITS, type Board } from "./types";

/** A random board, wilds and all, matches or not. */
function scramble(seed: number, wilds: number): Board {
  const rng = createRng(seed);
  return {
    rows: 6,
    cols: 5,
    tiles: Array.from({ length: 30 }, (_, id) => ({
      id,
      suit: pick(rng, SUITS),
      ...(nextFloat(rng) < wilds ? { kind: "wild" as const } : {}),
    })),
  };
}

describe("the quick match check", () => {
  // Three in a row where every tile that isn't wild is the same suit.
  const slow = (b: Board) => {
    const at = (r: number, c: number) => b.tiles[r * b.cols + c]!;
    for (let r = 0; r < b.rows; r++)
      for (let c = 0; c < b.cols; c++)
        for (const [dr, dc] of [
          [0, 1],
          [1, 0],
        ] as const) {
          if (r + 2 * dr >= b.rows || c + 2 * dc >= b.cols) continue;
          const suits = [0, 1, 2]
            .map((n) => at(r + n * dr, c + n * dc))
            .filter((t) => t.kind !== "wild")
            .map((t) => t.suit);
          if (new Set(suits).size <= 1) return true;
        }
    return false;
  };

  it("agrees with a plain search, and with findMatches", () => {
    for (let seed = 1; seed <= 600; seed++) {
      const board = scramble(seed, (seed % 4) * 0.06);
      expect(hasMatch(board)).toBe(slow(board));
      expect(findMatches(board).length > 0).toBe(slow(board));
    }
  });

  it("finds exactly the swaps that make a match", () => {
    let settled = 0;
    for (let seed = 1; seed <= 1500; seed++) {
      const board = scramble(seed, 0.02);
      if (slow(board)) continue;
      settled++;
      let want = 0;
      for (let row = 0; row < board.rows; row++)
        for (let col = 0; col < board.cols; col++) {
          const a = { row, col };
          if (
            col + 1 < board.cols &&
            slow(swapTiles(board, a, { row, col: col + 1 }))
          )
            want++;
          if (
            row + 1 < board.rows &&
            slow(swapTiles(board, a, { row: row + 1, col }))
          )
            want++;
        }
      expect(findValidMoves(board)).toHaveLength(want);
    }
    expect(settled).toBeGreaterThan(10);
  });
});
