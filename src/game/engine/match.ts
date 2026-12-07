import { index, inBounds, isAdjacent, swapTiles, tileAt } from "./board";
import type { Board, Cell, MatchGroup, Suit } from "./types";

type Run = { suit: Suit; cells: Cell[] };

/**
 * Find every run of 3+ along one line. A wild joins whichever suit it
 * sits next to, and a wild between two runs counts for both
 * (e.g. `c c * w w` is two runs of three).
 */
function runsInLine(board: Board, line: Cell[]): Run[] {
  const runs: Run[] = [];
  let i = 0;
  while (i < line.length) {
    let suit: Suit | null = null;
    let j = i;
    while (j < line.length) {
      const t = tileAt(board, line[j]!);
      if (!t) break;
      if (t.kind !== "wild") {
        if (suit === null) suit = t.suit;
        else if (t.suit !== suit) break;
      }
      j++;
    }
    if (j - i >= 3) {
      runs.push({
        suit: suit ?? tileAt(board, line[i]!)!.suit,
        cells: line.slice(i, j),
      });
      // Let trailing wilds start the next run too.
      let k = j;
      while (k > i + 1 && tileAt(board, line[k - 1]!)?.kind === "wild") k--;
      i = k < j ? k : j;
    } else {
      i++;
    }
  }
  return runs;
}

/**
 * All matches on the board. Runs of the same suit that share a cell are
 * merged into one group, so an L or T shape counts as one bigger match.
 */
export function findMatches(board: Board): MatchGroup[] {
  const runs: Run[] = [];
  for (let row = 0; row < board.rows; row++) {
    const line = Array.from({ length: board.cols }, (_, col) => ({ row, col }));
    runs.push(...runsInLine(board, line));
  }
  for (let col = 0; col < board.cols; col++) {
    const line = Array.from({ length: board.rows }, (_, row) => ({ row, col }));
    runs.push(...runsInLine(board, line));
  }

  // Union-find: merge same-suit runs that overlap.
  const parent = runs.map((_, i) => i);
  const root = (i: number): number =>
    parent[i] === i ? i : (parent[i] = root(parent[i]!));
  const owner = new Map<string, number[]>();
  runs.forEach((run, r) => {
    for (const cell of run.cells) {
      const key = `${run.suit}:${index(board, cell)}`;
      for (const other of owner.get(key) ?? []) parent[root(r)] = root(other);
      owner.set(key, [...(owner.get(key) ?? []), r]);
    }
  });

  const groups = new Map<number, MatchGroup>();
  runs.forEach((run, r) => {
    const g = groups.get(root(r)) ?? { suit: run.suit, cells: [] };
    for (const cell of run.cells) {
      if (!g.cells.some((c) => c.row === cell.row && c.col === cell.col))
        g.cells.push(cell);
    }
    groups.set(root(r), g);
  });
  return [...groups.values()];
}

export function swapMakesMatch(board: Board, a: Cell, b: Cell): boolean {
  if (!inBounds(board, a) || !inBounds(board, b) || !isAdjacent(a, b))
    return false;
  return findMatches(swapTiles(board, a, b)).length > 0;
}

/** Every swap that would make a match. Empty means the board is stuck. */
export function findValidMoves(board: Board): [Cell, Cell][] {
  const moves: [Cell, Cell][] = [];
  for (let row = 0; row < board.rows; row++) {
    for (let col = 0; col < board.cols; col++) {
      const a = { row, col };
      for (const b of [
        { row, col: col + 1 },
        { row: row + 1, col },
      ]) {
        if (swapMakesMatch(board, a, b)) moves.push([a, b]);
      }
    }
  }
  return moves;
}
