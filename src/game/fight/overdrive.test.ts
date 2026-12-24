import { describe, expect, it } from "vitest";
import {
  findValidMoves,
  newGame,
  strikeTiles,
  type CascadeStep,
  type Suit,
} from "../engine";
import {
  FRENZY_MOVES,
  effectsOfWave,
  newFight,
  newHero,
  playTurn,
  type FightState,
  type Hero,
} from "./fight";
import { fightOffers, levelFor, levelUp, unspent, xpForLevel } from "./levels";
import type { MonsterKind } from "./monsters";
import { PROC_CAP, RELIC_IDS } from "./relics";

const DUMMY: MonsterKind = {
  id: "rat",
  name: "Dummy",
  maxHp: 100000,
  damage: 1,
  every: 99,
};

function firstMove(f: FightState) {
  const [a, b] = findValidMoves(f.game.board)[0]!;
  const r = playTurn(f, a, b);
  if (!r.ok) throw new Error("expected a valid move");
  return r;
}

const wave = (suit: Suit, n: number) =>
  ({
    depth: 1,
    matches: [
      {
        suit,
        cells: Array.from({ length: n }, (_, col) => ({ row: 0, col })),
      },
    ],
    bombBlasts: 0,
  }) as unknown as CascadeStep;

describe("XP and mid-fight level-ups", () => {
  it("earns a point of XP for every tile matched", () => {
    const r = firstMove(newFight(4, DUMMY, { ...newHero(), xp: 0, level: 1 }));
    const tiles = r.steps.reduce(
      (n, s) => n + s.matches.reduce((m, g) => m + g.cells.length, 0),
      0,
    );
    expect(r.xp).toBe(tiles);
    expect(r.state.hero.xp).toBe(tiles);
  });

  it("pauses for a pick of three, then pays out the level", () => {
    const hero: Hero = { ...newHero(), xp: xpForLevel(3), level: 1 };
    const f = newFight(4, DUMMY, hero);
    expect(unspent(f.hero)).toBe(2);
    const offers = fightOffers(f);
    expect(offers).toHaveLength(3);
    const next = levelUp(f, offers[0]!.id);
    expect(next.hero).toMatchObject({
      level: 2,
      maxHp: hero.maxHp + 4,
      skills: { [offers[0]!.id]: 1 },
    });
    expect(unspent(next.hero)).toBe(1);
    // Only an offered skill can be taken.
    const notOffered = (
      ["fireball", "mend", "smoke", "thickskin"] as const
    ).find((id) => !offers.some((o) => o.id === id))!;
    expect(levelUp(f, notOffered)).toBe(f);
  });

  it("comes often early on, as levels should", () => {
    expect(levelFor(25)).toBe(2);
    expect(levelFor(500)).toBeGreaterThanOrEqual(6);
  });
});

describe("relics", () => {
  it("strike tiles as if matched, and cascade from there", () => {
    const game = newGame(3);
    const cells = [
      { row: 0, col: 0 },
      { row: 4, col: 4 },
    ];
    const { state, steps } = strikeTiles(game, cells, 2, "storm");
    expect(steps[0]).toMatchObject({
      depth: 2,
      proc: "storm",
      procCells: cells,
    });
    const struck = steps[0]!.matches.reduce((n, g) => n + g.cells.length, 0);
    expect(struck).toBe(2);
    expect(state.board.tiles.every(Boolean)).toBe(true);
    expect(game.board).not.toBe(state.board); // pure
  });

  it("go off, chain, and never past the cap", () => {
    const hero: Hero = { ...newHero(), relics: [...RELIC_IDS] };
    let procs = 0;
    let echoed = false;
    for (let seed = 1; seed <= 40; seed++) {
      const r = firstMove(newFight(seed, DUMMY, hero));
      procs += r.procs;
      expect(r.procs).toBeLessThanOrEqual(PROC_CAP);
      for (const s of r.steps.filter((s) => s.proc))
        expect(s.procCells!.length).toBeGreaterThan(0);
      if (r.echo > 0) echoed = true;
    }
    expect(procs).toBeGreaterThan(20);
    expect(echoed).toBe(true);
  });

  it("are the same every time from the same seed (saves replay exactly)", () => {
    const hero: Hero = { ...newHero(), relics: [...RELIC_IDS] };
    expect(firstMove(newFight(9, DUMMY, hero))).toEqual(
      firstMove(newFight(9, DUMMY, hero)),
    );
  });
});

describe("Overdrive", () => {
  it("frenzy doubles tile power, and counts down", () => {
    const calm = newHero();
    const wild = { ...newHero(), frenzy: 2 };
    expect(effectsOfWave(wave("sword", 3), wild).damage).toBe(
      2 * effectsOfWave(wave("sword", 3), calm).damage,
    );
    expect(firstMove(newFight(4, DUMMY, wild)).state.hero.frenzy).toBe(1);
  });

  it("fills from chains and bursts into a frenzy", () => {
    let surged = false;
    for (let seed = 1; seed <= 60 && !surged; seed++) {
      const r = firstMove(
        newFight(seed, DUMMY, { ...newHero(), overdrive: 99 }),
      );
      if (r.steps.length > 1) {
        expect(r.surged).toBe(true);
        expect(r.state.hero).toMatchObject({
          overdrive: 0,
          frenzy: FRENZY_MOVES,
        });
        surged = true;
      }
    }
    expect(surged).toBe(true);
  });
});
