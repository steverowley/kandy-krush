import { useState } from "preact/hooks";
import {
  isAdjacent,
  newGame,
  swapTiles,
  trySwap,
  type Cell,
  type GameState,
} from "../game/engine";
import { isMuted, setMuted, sound } from "../audio/sound";
import { Board } from "../game/view/Board";
import { useCascadePlayer } from "../game/view/useCascadePlayer";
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
  /** Back to the title screen. */
  onLeave?: () => void;
};

/** Practice — a calm board with no monster, target or move budget. */
export function Practice({
  seed,
  stepMs = prefersReducedMotion() ? 0 : 240,
  onLeave,
}: Props) {
  const [game, setGame] = useState<GameState>(() =>
    newGame(seed ?? randomSeed()),
  );
  const player = useCascadePlayer(stepMs, game.board);
  const { busy } = player;
  const [selected, setSelected] = useState<Cell | null>(null);
  const [line, setLine] = useState(
    "Swap two neighbouring tiles to make a row of three.",
  );
  const [muted, setMutedState] = useState(isMuted);

  const swap = async (a: Cell, b: Cell) => {
    setSelected(null);
    const result = trySwap(game, a, b);
    if (!result.ok) {
      sound.refuse();
      setLine(
        result.reason === "no-match"
          ? "No match. The tiles slide back."
          : "Only neighbouring tiles can swap.",
      );
      return;
    }

    const total = `+${result.scoreGained.toLocaleString()}`;
    setGame(result.state);
    const done = await player.play(
      swapTiles(game.board, a, b),
      result.steps,
      result.state.board,
      (step) => {
        setLine(`Wave ${step.depth}: ${step.chips} power × ${step.mult}`);
        sound.wave(
          step.depth,
          step.matches.map((m) => m.suit),
        );
        if (step.bombBlasts > 0) sound.bomb();
      },
    );
    if (!done) return;

    const waves = result.steps.length;
    const first = result.steps[0]!;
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
    const next = newGame(randomSeed());
    setGame(next);
    player.reset(next.board);
    setSelected(null);
    setLine("A fresh board. Swap two neighbouring tiles to begin.");
    sound.deal();
  };

  return (
    <main class="practice">
      <header class="practice__header">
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
        board={player.shown}
        selected={selected}
        clearing={player.clearing}
        busy={busy}
        onSelect={select}
        onSwap={(a, b) => void swap(a, b)}
      />

      <div class="practice__actions">
        <button type="button" class="btn btn--primary" onClick={restart}>
          New board
        </button>
        <button
          type="button"
          class="btn"
          aria-pressed={!muted}
          onClick={() => {
            setMuted(!muted);
            setMutedState(!muted);
          }}
        >
          {muted ? "Sound off" : "Sound on"}
        </button>
        {onLeave && (
          <button type="button" class="btn" onClick={onLeave}>
            Back
          </button>
        )}
      </div>
    </main>
  );
}
