import { useLayoutEffect, useRef } from "preact/hooks";
import type { Board as BoardData, Cell, Tile } from "../engine";
import { Dust } from "./Dust";
import { TileIcon } from "./TileIcon";
import "./Board.css";

export function tileLabel(tile: Tile): string {
  if (tile.kind === "wild") return "Wild";
  return tile.kind === "bomb" ? `${tile.suit}, bomb` : tile.suit;
}

/** A relic's effect to draw over the board for a moment. */
export type BoardFx = { id: number; kind: string; cells: Cell[] };

type Props = {
  board: BoardData;
  /** Relic effects playing right now (lightning, fire…). */
  effects?: BoardFx[];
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
  effects = [],
  selected,
  clearing,
  busy,
  onSelect,
  onSwap,
}: Props) {
  const grid = useRef<HTMLDivElement>(null);
  const drag = useRef<{ cell: Cell; x: number; y: number } | null>(null);
  const lastPos = useRef(new Map<string, Cell>());

  // Tiles keep their id as they move, so after each board change we can
  // slide every tile from where it was to where it is now (FLIP). Tiles
  // with no previous place drop in from above the board. Places are kept
  // as rows and columns, not pixels, so a rotated or resized screen can't
  // send tiles flying in from the old layout.
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const reduce =
      typeof matchMedia === "function" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pitchX = el.clientWidth / board.cols;
    const pitchY = el.clientHeight / board.rows;
    const next = new Map<string, Cell>();
    for (const btn of el.querySelectorAll<HTMLElement>("[data-id]")) {
      const now = {
        row: Number(btn.dataset.row),
        col: Number(btn.dataset.col),
      };
      next.set(btn.dataset.id!, now);
      if (reduce || typeof btn.animate !== "function") continue;
      const was = lastPos.current.get(btn.dataset.id!);
      const cols = was ? was.col - now.col : 0;
      const rows = was ? was.row - now.row : -(now.row + 1);
      if (cols === 0 && rows === 0) continue;
      btn.animate(
        [
          { transform: `translate(${cols * pitchX}px, ${rows * pitchY}px)` },
          { transform: "none" },
        ],
        {
          duration: Math.min(140 + Math.abs(rows) * 35, 380),
          easing: was && rows === 0 ? "ease-out" : "cubic-bezier(.5,0,.6,1.25)",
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
              tile.kind === "bomb" && "tile--bomb",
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
            <TileIcon suit={tile.suit} kind={tile.kind} />
          </button>
        );
      })}
      <Dust board={board} clearing={clearing} />
      {effects.length > 0 && (
        <svg
          class="board-fx"
          viewBox={`0 0 ${board.cols} ${board.rows}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {effects.map((fx) => (
            <Effect key={fx.id} fx={fx} />
          ))}
        </svg>
      )}
    </div>
  );
}

const centre = (c: Cell) => ({ x: c.col + 0.5, y: c.row + 0.5 });

/** One relic effect, in board units (one cell = 1). */
function Effect({ fx }: { fx: BoardFx }) {
  const pts = fx.cells.map(centre);
  if (fx.kind === "storm") {
    // A jagged bolt from the top of the board through every struck tile.
    const path: string[] = [];
    let prev = { x: pts[0]?.x ?? 0, y: -0.5 };
    for (const p of pts) {
      const jag = (((p.x * 7 + p.y * 3) * 10) % 9) / 9 - 0.5;
      const mx = (prev.x + p.x) / 2 + jag;
      const my = (prev.y + p.y) / 2;
      path.push(`L${mx.toFixed(2)},${my.toFixed(2)} L${p.x},${p.y}`);
      prev = p;
    }
    return (
      <g class="fx fx--storm">
        <path d={`M${pts[0]?.x ?? 0},-0.5 ${path.join(" ")}`} />
        {pts.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="0.45" />
        ))}
      </g>
    );
  }
  if (fx.kind === "bell") {
    return (
      <g class="fx fx--bell">
        {pts.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="0.42" />
        ))}
      </g>
    );
  }
  // Fire, mirrored bombs and gilding: a burst on each tile.
  return (
    <g class={`fx fx--${fx.kind}`}>
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="0.5" />
          {fx.kind === "mirror" && (
            <path d={`M${p.x},0 V${100} M0,${p.y} H${100}`} class="fx__cross" />
          )}
        </g>
      ))}
    </g>
  );
}
