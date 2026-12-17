import { afterEach, describe, expect, it } from "vitest";
import { endFight, newRun, runGems, type RunState } from "../run";
import { newHero } from "../fight";
import {
  buyUpgrade,
  emptyMeta,
  gemsFor,
  nextCost,
  perksOf,
  type Meta,
} from "./meta";
import { loadMeta, saveMeta } from "./storage";

afterEach(() => localStorage.clear());

describe("upgrades", () => {
  it("cost more each level, and stop at the max", () => {
    let meta: Meta = { gems: 1000, upgrades: {} };
    expect(nextCost(meta, "edge")).toBe(40);
    meta = buyUpgrade(meta, "edge");
    expect(meta).toEqual({ gems: 960, upgrades: { edge: 1 } });
    expect(nextCost(meta, "edge")).toBe(80);
    meta = buyUpgrade(meta, "edge");
    expect(nextCost(meta, "edge")).toBeNull();
    expect(buyUpgrade(meta, "edge")).toBe(meta);
  });

  it("can't be bought without the gems", () => {
    const meta = { gems: 9, upgrades: {} };
    expect(buyUpgrade(meta, "vitality")).toBe(meta);
  });

  it("give every new run a head start", () => {
    const meta: Meta = {
      gems: 0,
      upgrades: { vitality: 2, purse: 1, scholar: 3, edge: 1 },
    };
    expect(perksOf(meta)).toEqual({
      maxHp: 10,
      gold: 40,
      xpRate: 1.6,
      swordBonus: 1,
    });
    const run = newRun(1, meta);
    // The Knight starts on 44.
    expect(run.hero).toMatchObject({
      maxHp: 54,
      hp: 54,
      gold: 40,
      bonus: { sword: 1 },
    });
    // Floor 1 is worth 12 XP; Scholar III makes it 19.
    expect(endFight(run, run.hero, true).xp).toBe(19);
  });

  it("change nothing for a player who has none", () => {
    expect(newRun(1, emptyMeta())).toEqual(newRun(1));
  });
});

describe("gems", () => {
  it("pay per floor cleared, per boss, and for a win", () => {
    expect(gemsFor(9, 0, false)).toBe(9);
    expect(gemsFor(14, 1, false)).toBe(19);
    expect(gemsFor(30, 3, true)).toBe(65);
  });

  it("are counted from how a run ended", () => {
    const lost = (floor: number): RunState =>
      endFight({ ...newRun(1), floor }, newHero(), false);
    expect(runGems(lost(1))).toBe(0);
    expect(runGems(lost(10))).toBe(9);
    expect(runGems(lost(11))).toBe(15);
    const won = endFight({ ...newRun(1), floor: 30 }, newHero(), true);
    expect(runGems(won)).toBe(65);
  });
});

describe("saving", () => {
  it("round-trips gems and upgrades", () => {
    saveMeta({ gems: 12, upgrades: { purse: 2 } });
    expect(loadMeta()).toEqual({ gems: 12, upgrades: { purse: 2 } });
  });

  it("starts empty, and survives junk", () => {
    expect(loadMeta()).toEqual(emptyMeta());
    localStorage.setItem("dungeon:meta", "not json");
    expect(loadMeta()).toEqual(emptyMeta());
  });
});
