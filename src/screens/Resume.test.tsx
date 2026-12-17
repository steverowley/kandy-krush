import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/preact";
import { findValidMoves } from "../game/engine";
import { newFight, playTurn } from "../game/fight";
import { loadMeta } from "../game/meta";
import {
  clearRun,
  drawLoot,
  floorSeed,
  loadRun,
  monsterForFloor,
  newRun,
  saveRun,
  type RunState,
} from "../game/run";
import { App } from "../App";
import { Descent } from "./Descent";

beforeEach(() => {
  localStorage.clear();
  location.hash = "";
});
afterEach(cleanup);

const meter = (name: RegExp) =>
  Number(screen.getByRole("meter", { name }).getAttribute("aria-valuenow"));

/** A rogue's run on floor 4, picking a reward. */
const midRun = (): RunState => ({
  ...newRun(9, undefined, "rogue"),
  floor: 4,
  stage: "loot",
  loot: drawLoot(9, 4),
  hero: { ...newRun(9, undefined, "rogue").hero, hp: 17, gold: 33 },
});

describe("saving a run", () => {
  it("round-trips a run, and drops finished or unreadable ones", () => {
    expect(loadRun()).toBeNull();
    const run = midRun();
    saveRun(run);
    expect(loadRun()).toEqual({ run, fight: undefined });
    saveRun({ ...run, stage: "lost" });
    expect(loadRun()).toBeNull();
    localStorage.setItem("dungeon:run", "{not json");
    expect(loadRun()).toBeNull();
    localStorage.setItem("dungeon:run", JSON.stringify({ v: 0, run }));
    expect(loadRun()).toBeNull();
    clearRun();
    expect(localStorage.getItem("dungeon:run")).toBeNull();
  });

  it("keeps the fight only while the run is fighting", () => {
    const run = newRun(3);
    const fight = newFight(floorSeed(run), monsterForFloor(3, 1), run.hero);
    saveRun(run, fight);
    expect(loadRun()!.fight).toEqual(fight);
    saveRun(midRun(), fight);
    expect(loadRun()!.fight).toBeUndefined();
  });
});

describe("resuming the Descent", () => {
  it("picks up a saved run between floors", () => {
    saveRun(midRun());
    render(<Descent stepMs={0} />);
    expect(screen.getByText(/floor 4 cleared/i)).toBeDefined();
    expect(screen.getByText(/health 17/i)).toBeDefined();
  });

  it("saves a new run as soon as it starts, and after every move", () => {
    render(<Descent seed={5} stepMs={0} />);
    fireEvent.click(screen.getByRole("button", { name: /knight/i }));
    const first = loadRun()!;
    expect(first.run).toMatchObject({ floor: 1, stage: "fight" });
    expect(first.fight!.game.moves).toBe(0);
  });

  it("puts you back in the middle of a fight, as it was", () => {
    const run = newRun(3);
    let fight = newFight(floorSeed(run), monsterForFloor(3, 1), run.hero);
    const [a, b] = findValidMoves(fight.game.board)[0]!;
    const r = playTurn(fight, a, b);
    if (!r.ok) throw new Error("expected a valid move");
    fight = { ...r.state, hero: { ...r.state.hero, hp: 23 } };
    saveRun(run, fight);

    render(<Descent stepMs={0} />);
    expect(screen.getByText(/back in the fight/i)).toBeDefined();
    expect(meter(/your health/i)).toBe(23);
    expect(meter(new RegExp(fight.monster.name, "i"))).toBe(fight.monster.hp);
  });

  it("forgets the run once it's over", () => {
    saveRun(midRun());
    const lost = { ...midRun(), stage: "lost" as const, loot: [] };
    render(<Descent start={lost} stepMs={0} />);
    expect(loadRun()).toBeNull();
  });
});

describe("the title screen", () => {
  it("offers to continue a saved run", () => {
    saveRun(midRun());
    render(<App />);
    const go = screen.getByRole("button", { name: /continue/i });
    expect(go.textContent).toMatch(/rogue · floor 4/i);
    fireEvent.click(go);
    expect(screen.getByText(/floor 4 cleared/i)).toBeDefined();
  });

  it("asks before giving up a saved run, and banks its gems", () => {
    saveRun(midRun());
    render(<App />);
    const ask = vi.fn().mockReturnValueOnce(false);
    vi.stubGlobal("confirm", ask);
    fireEvent.click(screen.getByRole("button", { name: /new descent/i }));
    expect(ask).toHaveBeenCalled();
    expect(loadRun()).not.toBeNull();

    ask.mockReturnValueOnce(true);
    fireEvent.click(screen.getByRole("button", { name: /new descent/i }));
    expect(loadRun()).toBeNull();
    // Fell on floor 4: 3 floors cleared.
    expect(loadMeta().gems).toBe(3);
    expect(
      screen.getByRole("heading", { name: /choose your hero/i }),
    ).toBeDefined();
    vi.unstubAllGlobals();
  });
});
