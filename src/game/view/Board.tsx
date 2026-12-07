import { useRef } from "preact/hooks";
import type { Board as BoardData, Cell, Suit, Tile } from "../engine";
import "./Board.css";

/**
 * Placeholder glyphs until phase 2 art lands. Playing-card suits descend
 * from the tarot suits, so the mapping is thematic, not arbitrary.
 */
const GLYPH: Record<Suit, string> = {
  cups: "♥",
  wands: "♣",
  swords: "♠",
  pentacles: "♦",
};

export function tileLabel(tile: Tile): string {
  if (tile.kind === "wild") return "Wild";
  return tile.kind === "spark" ? `${tile.suit}, spark` : tile.suit;
}

type Props = {
  board: BoardData;
  selected: Cell | null;
  /** Cells flashing because they're about to clear. */
  clearing: Set<number>;
  busy: boolean;
  onSelect: (cell: Cell) => void;
  onSwap: (a: Cell, b: Cell) => void;
};

const SWIPE_PX = 18;

export function Board({
  board,
  selected,
  clearing,
  busy,
  onSelect,
  onSwap,
}: Props) {
  const grid = useRef<HTMLDivElement>(null);
  const drag = useRef<{ cell: Cell; x: number; y: number } | null>(null);

  const focusCell = (cell: Cell) => {
    grid.current
      ?.querySelector<HTMLButtonElement>(
        `[data-row="${cell.row}"][data-col="${cell.col}"]`,
      )
      ?.focus();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const el = e.target as HTMLElement;
    const row = Number(el.dataset.row);
    const col = Number(el.dataset.col);
    if (Number.isNaN(row)) return;
    const delta: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };
    const d = delta[e.key];
    if (d) {
      e.preventDefault();
      focusCell({
        row: Math.min(board.rows - 1, Math.max(0, row + d[0])),
        col: Math.min(board.cols - 1, Math.max(0, col + d[1])),
      });
    } else if (e.key === "Escape" && selected) {
      onSelect(selected); // selecting the selected cell clears it
    }
  };

  const onPointerDown = (e: PointerEvent, cell: Cell) => {
    drag.current = { cell, x: e.clientX, y: e.clientY };
  };

  const onPointerMove = (e: PointerEvent) => {
    const start = drag.current;
    if (!start || busy) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
    drag.current = null;
    const to =
      Math.abs(dx) > Math.abs(dy)
        ? { row: start.cell.row, col: start.cell.col + Math.sign(dx) }
        : { row: start.cell.row + Math.sign(dy), col: start.cell.col };
    if (
      to.row >= 0 &&
      to.row < board.rows &&
      to.col >= 0 &&
      to.col < board.cols
    ) {
      onSwap(start.cell, to);
    }
  };

  // Roving tabindex: one tile in the tab order; arrows move within the grid.
  const tabTarget = selected ?? { row: 0, col: 0 };

  return (
    <div
      ref={grid}
      class="board"
      role="group"
      aria-label="Board. Arrow keys move, Enter selects, then pick a neighbour to swap."
      aria-busy={busy}
      style={{ "--cols": board.cols }}
      onKeyDown={onKeyDown}
      onPointerMove={onPointerMove}
      onPointerUp={() => (drag.current = null)}
      onPointerLeave={() => (drag.current = null)}
    >
      {board.tiles.map((tile, i) => {
        const cell = { row: Math.floor(i / board.cols), col: i % board.cols };
        const isSelected =
          selected?.row === cell.row && selected.col === cell.col;
        if (!tile) return <div key={`empty-${i}`} class="tile tile--empty" />;
        return (
          <button
            key={tile.id}
            type="button"
            class={[
              "tile",
              `tile--${tile.kind === "wild" ? "wild" : tile.suit}`,
              tile.kind === "spark" && "tile--spark",
              isSelected && "tile--selected",
              clearing.has(i) && "tile--clearing",
            ]
              .filter(Boolean)
              .join(" ")}
            data-row={cell.row}
            data-col={cell.col}
            tabIndex={
              tabTarget.row === cell.row && tabTarget.col === cell.col ? 0 : -1
            }
            aria-label={`${tileLabel(tile)}, row ${cell.row + 1}, column ${cell.col + 1}`}
            aria-pressed={isSelected}
            disabled={busy}
            onClick={() => onSelect(cell)}
            onPointerDown={(e) => onPointerDown(e, cell)}
          >
            <span aria-hidden="true">
              {tile.kind === "wild" ? "✦" : GLYPH[tile.suit]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
