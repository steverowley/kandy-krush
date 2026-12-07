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
import { DripRow, MoonRow } from "../components/Ornaments";
import { Board } from "../game/view/Board";
import "./FreeReading.css";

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

/** Mode I — endless practice. No target, no move budget. */
export function FreeReading({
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
  const [reading, setReading] = useState(
    "Swap two neighbouring cards to make a row of three.",
  );
  const [muted, setMutedState] = useState(isMuted);
  // Bumped on every new move or reading so stale animations stop.
  const run = useRef(0);

  useEffect(() => () => void run.current++, []);

  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const swap = async (a: Cell, b: Cell) => {
    setSelected(null);
    const result = trySwap(game, a, b);
    if (!result.ok) {
      sound.refuse();
      setReading(
        result.reason === "no-match"
          ? "The cards refuse — that swap makes no match."
          : "Only neighbouring cards can swap.",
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
        setReading(
          `Wave ${step.depth}: ${step.chips} chips × ${step.mult} mult`,
        );
        sound.wave(step.depth);
        if (step.sparkBlasts > 0) sound.spark();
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
      sound.wave(result.steps.length);
    }

    const waves = result.steps.length;
    const first = result.steps[0]!;
    setShown(result.state.board);
    setReading(
      waves === 1
        ? `${first.chips} chips × ${first.mult} mult = ${total}`
        : `${waves}-wave cascade! ${total}` +
            (result.reshuffled ? " · the deck reshuffles" : ""),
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
    setReading("A fresh spread. Swap two neighbouring cards to begin.");
    sound.deal();
  };

  return (
    <main class="reading">
      <header class="reading__header">
        <MoonRow />
        <p class="reading__eyebrow">I · Free Reading</p>
        <h1 class="reading__title">Arcana Cascada</h1>
      </header>

      <dl class="reading__hud">
        <div>
          <dt>Score</dt>
          <dd data-testid="score">{game.score.toLocaleString()}</dd>
        </div>
        <div>
          <dt>Moves</dt>
          <dd data-testid="moves">{game.moves}</dd>
        </div>
      </dl>

      <p class="reading__line" role="status" aria-live="polite">
        {reading}
      </p>

      <Board
        board={shown}
        selected={selected}
        clearing={clearing}
        busy={busy}
        onSelect={select}
        onSwap={(a, b) => void swap(a, b)}
      />

      <DripRow />

      <div class="reading__actions">
        <button type="button" class="reading__button" onClick={restart}>
          New reading
        </button>
        <button
          type="button"
          class="reading__mute"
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
