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

/** Does this line hold a run of 3? The quick check, with nothing built. */
function hasRun(
  board: Board,
  start: number,
  stride: number,
  length: number,
): boolean {
  const { tiles } = board;
  let suit: Suit | null = null;
  let run = 0;
  // Wilds at the end of the current run: they can start the next one.
  let wilds = 0;
  for (let n = 0, i = start; n < length; n++, i += stride) {
    const t = tiles[i];
    if (!t) {
      suit = null;
      run = wilds = 0;
      continue;
    }
    if (t.kind === "wild") {
      run++;
      wilds++;
    } else if (suit === null || t.suit === suit) {
      suit = t.suit;
      run++;
      wilds = 0;
    } else {
      suit = t.suit;
      run = wilds + 1;
      wilds = 0;
    }
    if (run >= 3) return true;
  }
  return false;
}

const rowHasRun = (b: Board, row: number) => hasRun(b, row * b.cols, 1, b.cols);
const colHasRun = (b: Board, col: number) => hasRun(b, col, b.cols, b.rows);

/** Is there any match on the board? Much cheaper than finding them all. */
export function hasMatch(board: Board): boolean {
  for (let row = 0; row < board.rows; row++)
    if (rowHasRun(board, row)) return true;
  for (let col = 0; col < board.cols; col++)
    if (colHasRun(board, col)) return true;
  return false;
}

/**
 * All matches on the board. Runs of the same suit that share a cell are
 * merged into one group, so an L or T shape counts as one bigger match.
 */
export function findMatches(board: Board): MatchGroup[] {
  const runs: Run[] = [];
  for (let row = 0; row < board.rows; row++) {
    if (!rowHasRun(board, row)) continue;
    const line = Array.from({ length: board.cols }, (_, col) => ({ row, col }));
    runs.push(...runsInLine(board, line));
  }
  for (let col = 0; col < board.cols; col++) {
    if (!colHasRun(board, col)) continue;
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
  return hasMatch(swapTiles(board, a, b));
}

/** Every swap that would make a match. Empty means the board is stuck. */
export function findValidMoves(board: Board): [Cell, Cell][] {
  const moves: [Cell, Cell][] = [];
  // At rest there are no matches, so a swap can only make one in the
  // lines it touches.
  const settled = !hasMatch(board);
  const makesMatch = (a: Cell, b: Cell) => {
    if (!settled) return swapMakesMatch(board, a, b);
    if (!inBounds(board, b)) return false;
    const next = swapTiles(board, a, b);
    return (
      rowHasRun(next, a.row) ||
      colHasRun(next, a.col) ||
      (a.row === b.row ? colHasRun(next, b.col) : rowHasRun(next, b.row))
    );
  };
  for (let row = 0; row < board.rows; row++) {
    for (let col = 0; col < board.cols; col++) {
      const a = { row, col };
      for (const b of [
        { row, col: col + 1 },
        { row: row + 1, col },
      ]) {
        if (makesMatch(a, b)) moves.push([a, b]);
      }
    }
  }
  return moves;
}
