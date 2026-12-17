import type { FightState } from "../fight";
import type { RunState } from "./run";

/**
 * Save and resume: the run in progress (and the fight, if one is under
 * way) is kept on this device after every move, so closing the tab or
 * the phone killing Safari loses nothing.
 */
export type SavedRun = { run: RunState; fight?: FightState };

const KEY = "dungeon:run";
/** Bump when RunState or FightState change shape; older saves are dropped. */
const VERSION = 1;

export function saveRun(run: RunState, fight?: FightState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: VERSION, run, fight }));
  } catch {
    // Storage can be off (private browsing); the run just isn't kept.
  }
}

/** The saved run, or null if there's none (or it can't be read). */
export function loadRun(): SavedRun | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { v?: number } & Partial<SavedRun>;
    if (data.v !== VERSION || !data.run?.hero || !data.run.stage) return null;
    // A finished run has nothing to resume.
    if (data.run.stage === "lost" || data.run.stage === "won") return null;
    const fight =
      data.run.stage === "fight" && data.fight?.game ? data.fight : undefined;
    return { run: data.run, fight };
  } catch {
    return null;
  }
}

export function clearRun(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
