import { useLayoutEffect, useRef } from "preact/hooks";
import type { Board as BoardData, Cell, Tile } from "../engine";
import { SuitIcon } from "./SuitIcon";
import "./Board.css";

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
  const lastPos = useRef(new Map<string, DOMRect>());

  // Tiles keep their id as they move, so after each board change we can
  // slide every tile from where it was to where it is now (FLIP). Tiles
  // with no previous position drop in from above the board.
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const reduce =
      typeof matchMedia === "function" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top = el.getBoundingClientRect().top;
    const next = new Map<string, DOMRect>();
    for (const btn of el.querySelectorAll<HTMLElement>("[data-id]")) {
      const now = btn.getBoundingClientRect();
      next.set(btn.dataset.id!, now);
      if (reduce || typeof btn.animate !== "function") continue;
      const was = lastPos.current.get(btn.dataset.id!);
      const dx = was ? was.left - now.left : 0;
      const dy = was ? was.top - now.top : top - now.bottom;
      if (dx === 0 && dy === 0) continue;
      const cells = Math.abs(dy) / (now.height || 1);
      btn.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
        {
          duration: Math.min(140 + cells * 35, 380),
          easing: was && dy === 0 ? "ease-out" : "cubic-bezier(.5,0,.6,1.25)",
        },
      );
    }
    lastPos.current = next;
  }, [board]);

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
            data-id={tile.id}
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
            <SuitIcon suit={tile.suit} kind={tile.kind} />
          </button>
        );
      })}
    </div>
  );
}
