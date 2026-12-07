import { cellAt, index, mintTile, type Deck } from "./board";
import { findMatches } from "./match";
import { pick } from "./rng";
import { scoreWave } from "./scoring";
import {
  SUITS,
  type Board,
  type CascadeStep,
  type Cell,
  type Tile,
} from "./types";

/** Drop tiles down into gaps, then deal new tiles into the gaps at the top. */
export function collapseAndRefill(board: Board, deck: Deck): Board {
  const tiles = board.tiles.slice();
  for (let col = 0; col < board.cols; col++) {
    let write = board.rows - 1;
    for (let row = board.rows - 1; row >= 0; row--) {
      const t = tiles[row * board.cols + col];
      if (t) tiles[write-- * board.cols + col] = t;
    }
    while (write >= 0)
      tiles[write-- * board.cols + col] = mintTile(deck, pick(deck.rng, SUITS));
  }
  return { ...board, tiles };
}

const sameCell = (a: Cell, b: Cell) => a.row === b.row && a.col === b.col;

/**
 * Resolve every match on the board, wave after wave, until it settles.
 * `focus` is the pair of cells the player swapped: a special tile earned
 * on the first wave is planted where the player moved, when possible.
 */
export function resolveCascades(
  start: Board,
  deck: Deck,
  focus: Cell[] = [],
): { board: Board; steps: CascadeStep[] } {
  let board = start;
  const steps: CascadeStep[] = [];

  for (let depth = 1; depth <= 100; depth++) {
    const matches = findMatches(board);
    if (matches.length === 0) break;

    const clear = new Set<number>();
    for (const g of matches)
      for (const c of g.cells) clear.add(index(board, c));

    // Plant one special per match of 4+, rescuing that cell from the clear.
    const planted: { cell: Cell; tile: Tile }[] = [];
    for (const g of matches) {
      if (g.cells.length < 4) continue;
      const free = g.cells.filter(
        (c) =>
          !board.tiles[index(board, c)]?.kind &&
          !planted.some((p) => sameCell(p.cell, c)),
      );
      if (free.length === 0) continue;
      const cell =
        (depth === 1
          ? free.find((c) => focus.some((f) => sameCell(f, c)))
          : undefined) ?? free[Math.floor(free.length / 2)]!;
      planted.push({
        cell,
        tile: mintTile(deck, g.suit, g.cells.length >= 5 ? "wild" : "spark"),
      });
    }
    for (const p of planted) clear.delete(index(board, p.cell));

    // Sparks caught in the clear blast their row and column — and can chain.
    let sparkBlasts = 0;
    const plantedIdx = new Set(planted.map((p) => index(board, p.cell)));
    let frontier = [...clear];
    while (frontier.length > 0) {
      const next: number[] = [];
      for (const i of frontier) {
        if (board.tiles[i]?.kind !== "spark") continue;
        sparkBlasts++;
        const { row, col } = cellAt(board, i);
        const line = [
          ...Array.from({ length: board.cols }, (_, c) => row * board.cols + c),
          ...Array.from({ length: board.rows }, (_, r) => r * board.cols + col),
        ];
        for (const j of line) {
          if (!clear.has(j) && !plantedIdx.has(j)) {
            clear.add(j);
            next.push(j);
          }
        }
      }
      frontier = next;
    }

    const tiles = board.tiles.slice();
    for (const i of clear) tiles[i] = null;
    for (const p of planted) tiles[index(board, p.cell)] = p.tile;

    const { chips, mult, score } = scoreWave(
      clear.size,
      sparkBlasts,
      matches.map((g) => g.cells.length),
      depth,
    );
    const cleared = [...clear]
      .sort((a, b) => a - b)
      .map((i) => cellAt(board, i));
    board = collapseAndRefill({ ...board, tiles }, deck);
    steps.push({
      depth,
      matches,
      cleared,
      planted,
      sparkBlasts,
      chips,
      mult,
      score,
      board,
    });
  }

  return { board, steps };
}
