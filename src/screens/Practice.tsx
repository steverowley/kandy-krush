import { useEffect, useRef, useState } from "preact/hooks";
import {
  isAdjacent,
  newGame,
  swapTiles,
  trySwap,
  type Board as BoardData,
  type Cell,
  type GameState,
} from "../game/engine";
import { isMuted, setMuted, sound } from "../audio/sound";
import { Divider } from "../components/Ornaments";
import { Board } from "../game/view/Board";
import "./Practice.css";

const randomSeed = () => Math.floor(Math.random() * 2 ** 32);

const prefersReducedMotion = () =>
  typeof matchMedia === "function" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;

type Props = {
  /** Fixed seed for tests; random otherwise. */
  seed?: number;
  /** Pause between cascade frames. 0 = apply moves instantly. */
  stepMs?: number;
};

/** Practice — a calm board with no monster, target or move budget. */
export function Practice({
  seed,
  stepMs = prefersReducedMotion() ? 0 : 240,
}: Props) {
  const [game, setGame] = useState<GameState>(() =>
    newGame(seed ?? randomSeed()),
  );
  const [shown, setShown] = useState<BoardData>(game.board);
  const [clearing, setClearing] = useState<Set<number>>(new Set());
  const [selected, setSelected] = useState<Cell | null>(null);
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState(
    "Swap two neighbouring tiles to make a row of three.",
  );
  const [muted, setMutedState] = useState(isMuted);
  // Bumped on every new move or board so stale animations stop.
  const run = useRef(0);

  useEffect(() => () => void run.current++, []);

  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const swap = async (a: Cell, b: Cell) => {
    setSelected(null);
    const result = trySwap(game, a, b);
    if (!result.ok) {
      sound.refuse();
      setLine(
        result.reason === "no-match"
          ? "No match — the tiles slide back."
          : "Only neighbouring tiles can swap.",
      );
      return;
    }

    const token = ++run.current;
    const total = `+${result.scoreGained.toLocaleString()}`;
    setGame(result.state);

    if (stepMs > 0) {
      setBusy(true);
      let before = swapTiles(game.board, a, b);
      for (const step of result.steps) {
        setShown(before);
        setClearing(
          new Set(step.cleared.map((c) => c.row * before.cols + c.col)),
        );
        setLine(`Wave ${step.depth}: ${step.chips} power × ${step.mult}`);
        sound.wave(
          step.depth,
          step.matches.map((m) => m.suit),
        );
        if (step.bombBlasts > 0) sound.bomb();
        await wait(stepMs);
        if (run.current !== token) return;
        setClearing(new Set());
        setShown(step.board);
        await wait(stepMs);
        if (run.current !== token) return;
        before = step.board;
      }
      setBusy(false);
    } else {
      sound.wave(
        result.steps.length,
        result.steps.at(-1)!.matches.map((m) => m.suit),
      );
    }

    const waves = result.steps.length;
    const first = result.steps[0]!;
    setShown(result.state.board);
    setLine(
      waves === 1
        ? `${first.chips} power × ${first.mult} = ${total}`
        : `${waves}-wave chain! ${total}` +
            (result.reshuffled ? " · the board reshuffles" : ""),
    );
  };

  const select = (cell: Cell) => {
    if (busy) return;
    if (selected && selected.row === cell.row && selected.col === cell.col)
      setSelected(null);
    else if (selected && isAdjacent(selected, cell)) void swap(selected, cell);
    else {
      sound.select();
      setSelected(cell);
    }
  };

  const restart = () => {
    run.current++;
    const next = newGame(randomSeed());
    setGame(next);
    setShown(next.board);
    setClearing(new Set());
    setSelected(null);
    setBusy(false);
    setLine("A fresh board. Swap two neighbouring tiles to begin.");
    sound.deal();
  };

  return (
    <main class="practice">
      <header class="practice__header">
        <Divider />
        <p class="practice__eyebrow">Practice</p>
        <h1 class="practice__title">Dungeon Cascade</h1>
      </header>

      <dl class="practice__hud">
        <div>
          <dt>Score</dt>
          <dd data-testid="score">{game.score.toLocaleString()}</dd>
        </div>
        <div>
          <dt>Moves</dt>
          <dd data-testid="moves">{game.moves}</dd>
        </div>
      </dl>

      <p class="practice__line" role="status" aria-live="polite">
        {line}
      </p>

      <Board
        board={shown}
        selected={selected}
        clearing={clearing}
        busy={busy}
        onSelect={select}
        onSwap={(a, b) => void swap(a, b)}
      />

      <Divider />

      <div class="practice__actions">
        <button type="button" class="practice__button" onClick={restart}>
          New board
        </button>
        <button
          type="button"
          class="practice__mute"
          aria-pressed={!muted}
          onClick={() => {
            setMuted(!muted);
            setMutedState(!muted);
          }}
        >
          {muted ? "Sound off" : "Sound on"}
        </button>
      </div>
    </main>
  );
}
