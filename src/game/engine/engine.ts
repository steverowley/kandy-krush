import {
  cloneDeck,
  fillWithoutMatches,
  inBounds,
  isAdjacent,
  shuffled,
  swapTiles,
  type Deck,
} from "./board";
import { resolveCascades, strike } from "./cascade";
import { findMatches, findValidMoves } from "./match";
import { createRng, nextFloat, nextInt } from "./rng";
import type { Board, CascadeStep, Cell, Tile, TileKind } from "./types";

/** Everything needed to save and resume a game. Plain JSON-safe data. */
export type GameState = {
  board: Board;
  deck: Deck;
  score: number;
  moves: number;
};

export type MoveResult =
  | { ok: false; reason: "not-adjacent" | "no-match" }
  | {
      ok: true;
      state: GameState;
      steps: CascadeStep[];
      scoreGained: number;
      /** True when the board had no moves left and was reshuffled. */
      reshuffled: boolean;
    };

function isPlayable(board: Board): boolean {
  return findMatches(board).length === 0 && findValidMoves(board).length > 0;
}

/** Deal a fresh board: no matches at rest, at least one move available. */
export function dealBoard(rows: number, cols: number, deck: Deck): Board {
  for (;;) {
    const board = fillWithoutMatches(rows, cols, deck);
    if (findValidMoves(board).length > 0) return board;
  }
}

/** Rearrange a stuck board until it has a move (falls back to a fresh deal). */
export function reshuffle(board: Board, deck: Deck): Board {
  for (let attempt = 0; attempt < 50; attempt++) {
    const next = shuffled(board, deck);
    if (isPlayable(next)) return next;
  }
  return dealBoard(board.rows, board.cols, deck);
}

export function newGame(seed: number, rows = 8, cols = 8): GameState {
  const deck: Deck = { rng: createRng(seed), nextId: 1 };
  return { board: dealBoard(rows, cols, deck), deck, score: 0, moves: 0 };
}

/**
 * Turn the tile at `cell` into a bomb of the same suit (a skill's doing,
 * not a move). Null if the cell is off the board or already a bomb.
 * A wild tile becomes a bomb too. Pure.
 */
export function plantBomb(state: GameState, cell: Cell): GameState | null {
  const { board } = state;
  if (!inBounds(board, cell)) return null;
  const i = cell.row * board.cols + cell.col;
  const tile = board.tiles[i];
  if (!tile || tile.kind === "bomb") return null;
  const tiles = board.tiles.slice();
  tiles[i] = { ...tile, kind: "bomb" };
  return { ...state, board: { ...board, tiles } };
}

/** Attempt the player's swap. Pure: the input state is never changed. */
export function trySwap(state: GameState, a: Cell, b: Cell): MoveResult {
  const { board } = state;
  if (!inBounds(board, a) || !inBounds(board, b) || !isAdjacent(a, b)) {
    return { ok: false, reason: "not-adjacent" };
  }
  const swapped = swapTiles(board, a, b);
  if (findMatches(swapped).length === 0)
    return { ok: false, reason: "no-match" };

  const deck = cloneDeck(state.deck);
  const { board: settled, steps } = resolveCascades(swapped, deck, [b, a]);
  const reshuffled = findValidMoves(settled).length === 0;
  const finalBoard = reshuffled ? reshuffle(settled, deck) : settled;
  const scoreGained = steps.reduce((sum, s) => sum + s.score, 0);

  return {
    ok: true,
    state: {
      board: finalBoard,
      deck,
      score: state.score + scoreGained,
      moves: state.moves + 1,
    },
    steps,
    scoreGained,
    reshuffled,
  };
}

/** What a relic's effect did to the board: the new state and its waves. */
export type Aftermath = { state: GameState; steps: CascadeStep[] };

/** Reshuffle a settled board that has no moves left. */
function unstick(board: Board, deck: Deck): Board {
  return findValidMoves(board).length === 0 ? reshuffle(board, deck) : board;
}

/**
 * Clear `cells` (a relic's lightning, fire…) and let the board cascade
 * from there, waves numbered from `depth`. Pure.
 */
export function strikeTiles(
  state: GameState,
  cells: Cell[],
  depth: number,
  proc: string,
): Aftermath {
  const deck = cloneDeck(state.deck);
  const { board, steps } = strike(state.board, deck, cells, depth, proc);
  if (steps.length === 0) return { state, steps };
  const score = steps.reduce((sum, s) => sum + s.score, state.score);
  return {
    state: { ...state, board: unstick(board, deck), deck, score },
    steps,
  };
}

/**
 * Turn tiles into specials (a relic's doing), then resolve any matches
 * that makes. Pure.
 */
export function convertTiles(
  state: GameState,
  cells: Cell[],
  kind: TileKind,
  depth: number,
): Aftermath {
  const tiles = state.board.tiles.slice();
  for (const c of cells) {
    const i = c.row * state.board.cols + c.col;
    const t = tiles[i];
    if (t) tiles[i] = { ...t, kind };
  }
  const deck = cloneDeck(state.deck);
  const { board, steps } = resolveCascades(
    { ...state.board, tiles },
    deck,
    [],
    depth,
  );
  const score = steps.reduce((sum, s) => sum + s.score, state.score);
  return {
    state: { ...state, board: unstick(board, deck), deck, score },
    steps,
  };
}

/**
 * `n` different random cells whose tiles pass `keep`, using the game's
 * own random stream (so a saved game replays the same). Pure.
 */
export function randomCells(
  state: GameState,
  n: number,
  keep: (tile: Tile) => boolean = () => true,
): { state: GameState; cells: Cell[] } {
  const deck = cloneDeck(state.deck);
  const pool: Cell[] = [];
  state.board.tiles.forEach((t, i) => {
    if (t && keep(t))
      pool.push({
        row: Math.floor(i / state.board.cols),
        col: i % state.board.cols,
      });
  });
  const cells: Cell[] = [];
  while (cells.length < n && pool.length > 0)
    cells.push(pool.splice(nextInt(deck.rng, pool.length), 1)[0]!);
  return { state: { ...state, deck }, cells };
}

/** A roll that comes up `chance` of the time, from the game's stream. */
export function roll(
  state: GameState,
  chance: number,
): { state: GameState; hit: boolean } {
  const deck = cloneDeck(state.deck);
  return { state: { ...state, deck }, hit: nextFloat(deck.rng) < chance };
}
