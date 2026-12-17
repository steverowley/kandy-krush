import {
  cloneDeck,
  fillWithoutMatches,
  inBounds,
  isAdjacent,
  shuffled,
  swapTiles,
  type Deck,
} from "./board";
import { resolveCascades } from "./cascade";
import { findMatches, findValidMoves } from "./match";
import { createRng } from "./rng";
import type { Board, CascadeStep, Cell } from "./types";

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
