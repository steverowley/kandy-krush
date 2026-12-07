import { nextInt, pick, type Rng } from "./rng";
import {
  SUITS,
  type Board,
  type Cell,
  type Suit,
  type Tile,
  type TileKind,
} from "./types";

/**
 * Everything that changes as new tiles are dealt: the random stream and
 * the tile-id counter. Plain data, so it can be saved as JSON.
 */
export type Deck = { rng: Rng; nextId: number };

export function cloneDeck(deck: Deck): Deck {
  return { rng: { state: deck.rng.state }, nextId: deck.nextId };
}

export function mintTile(deck: Deck, suit: Suit, kind?: TileKind): Tile {
  const tile: Tile = { id: deck.nextId++, suit };
  if (kind) tile.kind = kind;
  return tile;
}

export function index(board: Board, cell: Cell): number {
  return cell.row * board.cols + cell.col;
}

export function cellAt(board: Board, i: number): Cell {
  return { row: Math.floor(i / board.cols), col: i % board.cols };
}

export function tileAt(board: Board, cell: Cell): Tile | null {
  return board.tiles[index(board, cell)] ?? null;
}

export function inBounds(board: Board, cell: Cell): boolean {
  return (
    cell.row >= 0 &&
    cell.row < board.rows &&
    cell.col >= 0 &&
    cell.col < board.cols
  );
}

export function isAdjacent(a: Cell, b: Cell): boolean {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

export function swapTiles(board: Board, a: Cell, b: Cell): Board {
  const tiles = board.tiles.slice();
  const ia = index(board, a);
  const ib = index(board, b);
  [tiles[ia], tiles[ib]] = [tiles[ib]!, tiles[ia]!];
  return { ...board, tiles };
}

/** Build a board from a grid of suit initials — handy for tests. */
export function boardFromRows(rows: string[], deck: Deck): Board {
  const bySymbol: Record<string, Suit> = {
    c: "cups",
    w: "wands",
    s: "swords",
    p: "pentacles",
  };
  const tiles: Tile[] = [];
  for (const line of rows) {
    for (const ch of line) {
      const suit = bySymbol[ch.toLowerCase()];
      if (ch === "*") tiles.push(mintTile(deck, "cups", "wild"));
      else if (suit)
        tiles.push(
          mintTile(deck, suit, ch === ch.toUpperCase() ? "spark" : undefined),
        );
      else throw new Error(`Unknown tile symbol "${ch}"`);
    }
  }
  return { rows: rows.length, cols: rows[0]!.length, tiles };
}

/**
 * Fill a board so no match exists at rest: each cell avoids the suit that
 * would complete a run with the two cells to its left or above it.
 */
export function fillWithoutMatches(
  rows: number,
  cols: number,
  deck: Deck,
): Board {
  const tiles: Tile[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const banned = new Set<Suit>();
      const i = row * cols + col;
      if (col >= 2 && tiles[i - 1]!.suit === tiles[i - 2]!.suit)
        banned.add(tiles[i - 1]!.suit);
      if (row >= 2 && tiles[i - cols]!.suit === tiles[i - 2 * cols]!.suit) {
        banned.add(tiles[i - cols]!.suit);
      }
      tiles.push(
        mintTile(
          deck,
          pick(
            deck.rng,
            SUITS.filter((s) => !banned.has(s)),
          ),
        ),
      );
    }
  }
  return { rows, cols, tiles };
}

/** Shuffle tile positions in place of the board (Fisher–Yates). */
export function shuffled(board: Board, deck: Deck): Board {
  const tiles = board.tiles.slice();
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = nextInt(deck.rng, i + 1);
    [tiles[i], tiles[j]] = [tiles[j]!, tiles[i]!];
  }
  return { ...board, tiles };
}
