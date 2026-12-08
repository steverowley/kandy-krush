import { useEffect, useRef, useState } from "preact/hooks";
import type { Board, CascadeStep } from "../engine";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Plays a move's cascade on screen one wave at a time: flash the cells
 * about to clear, then show the settled board, `stepMs` apart. With
 * `stepMs` 0 it jumps straight to the end (reduced motion, tests).
 *
 * Starting a new animation or calling `reset` cancels one in progress.
 */
export function useCascadePlayer(stepMs: number, initial: Board) {
  const [shown, setShown] = useState<Board>(initial);
  const [clearing, setClearing] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  // Bumped on every new animation or reset, so stale ones stop.
  const run = useRef(0);

  useEffect(() => () => void run.current++, []);

  /**
   * Animate from `start` (the board just after the swap) through `steps`
   * to `end`. `onWave` runs as each wave clears. Resolves false if a
   * newer animation or a reset cancelled this one.
   */
  const play = async (
    start: Board,
    steps: CascadeStep[],
    end: Board,
    onWave: (step: CascadeStep, index: number) => void,
  ): Promise<boolean> => {
    const token = ++run.current;
    if (stepMs > 0) {
      setBusy(true);
      let before = start;
      for (const [i, step] of steps.entries()) {
        setShown(before);
        setClearing(
          new Set(step.cleared.map((c) => c.row * before.cols + c.col)),
        );
        onWave(step, i);
        await wait(stepMs);
        if (run.current !== token) return false;
        setClearing(new Set());
        setShown(step.board);
        await wait(stepMs);
        if (run.current !== token) return false;
        before = step.board;
      }
      setBusy(false);
    } else {
      steps.forEach(onWave);
    }
    setShown(end);
    return true;
  };

  const reset = (board: Board) => {
    run.current++;
    setShown(board);
    setClearing(new Set());
    setBusy(false);
  };

  return { shown, clearing, busy, play, reset };
}
