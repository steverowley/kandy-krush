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
  firstDepth = 1,
): { board: Board; steps: CascadeStep[] } {
  let board = start;
  const steps: CascadeStep[] = [];

  for (let depth = firstDepth; depth <= firstDepth + 99; depth++) {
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
        (depth === firstDepth
          ? free.find((c) => focus.some((f) => sameCell(f, c)))
          : undefined) ?? free[Math.floor(free.length / 2)]!;
      planted.push({
        cell,
        tile: mintTile(deck, g.suit, g.cells.length >= 5 ? "wild" : "bomb"),
      });
    }
    for (const p of planted) clear.delete(index(board, p.cell));

    // Bombs caught in the clear blast their row and column — and can chain.
    let bombBlasts = 0;
    const plantedIdx = new Set(planted.map((p) => index(board, p.cell)));
    let frontier = [...clear];
    while (frontier.length > 0) {
      const next: number[] = [];
      for (const i of frontier) {
        if (board.tiles[i]?.kind !== "bomb") continue;
        bombBlasts++;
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
      bombBlasts,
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
      bombBlasts,
      chips,
      mult,
      score,
      board,
    });
  }

  return { board, steps };
}

/**
 * Clear `cells` because something other than a match struck them (a
 * relic's lightning, fire…), then let the board fall and cascade as
 * usual. Struck bombs go off, and can set off others. The struck tiles
 * are reported as `matches` (grouped by suit) so they act as if matched;
 * tiles a bomb catches only count as blasts, as with a normal match.
 */
export function strike(
  start: Board,
  deck: Deck,
  cells: Cell[],
  depth: number,
  proc: string,
): { board: Board; steps: CascadeStep[] } {
  const struck = cells.filter((c, i) => {
    const t = start.tiles[index(start, c)];
    return t && cells.findIndex((d) => sameCell(c, d)) === i;
  });
  if (struck.length === 0) return { board: start, steps: [] };

  const clear = new Set(struck.map((c) => index(start, c)));
  let bombBlasts = 0;
  let frontier = [...clear];
  while (frontier.length > 0) {
    const next: number[] = [];
    for (const i of frontier) {
      if (start.tiles[i]?.kind !== "bomb") continue;
      bombBlasts++;
      const { row, col } = cellAt(start, i);
      const line = [
        ...Array.from({ length: start.cols }, (_, c) => row * start.cols + c),
        ...Array.from({ length: start.rows }, (_, r) => r * start.cols + col),
      ];
      for (const j of line) {
        if (clear.has(j)) continue;
        clear.add(j);
        next.push(j);
      }
    }
    frontier = next;
  }

  const groups = new Map<string, Cell[]>();
  for (const c of struck) {
    const suit = start.tiles[index(start, c)]!.suit;
    groups.set(suit, [...(groups.get(suit) ?? []), c]);
  }
  const matches = [...groups].map(([suit, cs]) => ({
    suit: suit as Tile["suit"],
    cells: cs,
  }));

  const tiles = start.tiles.slice();
  for (const i of clear) tiles[i] = null;
  const board = collapseAndRefill({ ...start, tiles }, deck);
  const { chips, mult, score } = scoreWave(clear.size, bombBlasts, [], depth);
  const first: CascadeStep = {
    depth,
    matches,
    cleared: [...clear].sort((a, b) => a - b).map((i) => cellAt(start, i)),
    planted: [],
    bombBlasts,
    chips,
    mult,
    score,
    board,
    proc,
    procCells: struck,
  };
  const rest = resolveCascades(board, deck, [], depth + 1);
  return { board: rest.board, steps: [first, ...rest.steps] };
}
