import { beforeEach, describe, expect, it } from "vitest";
import { newRun } from "../game/run";
import {
  NAME_RULE,
  keepPending,
  peekPending,
  takePending,
  toPosted,
} from "./online";

beforeEach(() => localStorage.clear());

describe("posting runs", () => {
  it("posts only finished runs with a class", () => {
    const run = { ...newRun(4, undefined, "rogue"), floor: 9, moves: 321 };
    expect(toPosted(run)).toBeNull(); // still fighting
    expect(toPosted({ ...run, stage: "lost" })).toEqual({
      cls: "rogue",
      floor: 9,
      won: false,
      moves: 321,
      level: 1,
      seed: 4,
    });
    expect(toPosted({ ...run, floor: 30, stage: "won" })?.won).toBe(true);
    const classless = { ...run, stage: "lost" as const };
    delete classless.hero.cls;
    expect(toPosted({ ...classless, hero: { ...classless.hero } })).toBeNull();
  });

  it("keeps a run until sign-in, then hands it over once", () => {
    const run = toPosted({ ...newRun(4), stage: "lost" })!;
    expect(peekPending()).toBeNull();
    keepPending(run);
    expect(peekPending()).toEqual(run);
    expect(takePending()).toEqual(run);
    expect(takePending()).toBeNull();
  });

  it("accepts the same names the database does", () => {
    for (const ok of ["Night Lord", "steve_99", "A-B"])
      expect(NAME_RULE.test(ok)).toBe(true);
    for (const bad of ["ab", "x".repeat(21), "<script>", "émile"])
      expect(NAME_RULE.test(bad)).toBe(false);
  });
});
