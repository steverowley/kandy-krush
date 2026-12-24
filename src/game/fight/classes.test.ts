import { describe, expect, it } from "vitest";
import {
  findValidMoves,
  newGame,
  plantBomb,
  type CascadeStep,
  type Suit,
} from "../engine";
import {
  CLASSES,
  CLASS_FOCUS,
  isUnlocked,
  newlyUnlocked,
  unlockProgress,
} from "./classes";
import {
  BOMB_DAMAGE,
  effectsOfWave,
  newFight,
  newHero,
  playTurn,
  swordFactor,
  type FightState,
  type Hero,
} from "./fight";
import type { MonsterKind } from "./monsters";
import {
  BACKSTAB,
  BLOODLUST,
  POISON,
  RAGE,
  RIPOSTE,
  RIPOSTE_HEAL,
  RIPOSTE_KEEP,
  VOLATILE,
  chargeSkills,
  fireSkill,
  startingArmour,
} from "./skills";

const DUMMY: MonsterKind = {
  id: "rat",
  name: "Training Dummy",
  maxHp: 1000,
  damage: 8,
  every: 1,
};

/** A wave with one match group of `n` tiles of `suit`. */
const wave = (suit: Suit, n: number, bombBlasts = 0) =>
  ({
    depth: 1,
    matches: [
      {
        suit,
        cells: Array.from({ length: n }, (_, col) => ({ row: 0, col })),
      },
    ],
    bombBlasts,
  }) as unknown as CascadeStep;

const full = (hero: Hero): Hero => {
  // One move half-fills a skill at most.
  const all = { sword: 99, shield: 99, potion: 99, coin: 99 };
  return chargeSkills(chargeSkills(hero, all), all);
};

/** Play the fight's first valid move. */
function firstMove(f: FightState) {
  const [a, b] = findValidMoves(f.game.board)[0]!;
  const r = playTurn(f, a, b);
  if (!r.ok) throw new Error("expected a valid move");
  return r;
}

describe("unlocks", () => {
  it("opens the Knight from the start and the rest by playing", () => {
    const none = { best: 0, damage: 0 };
    expect(isUnlocked("knight", none)).toBe(true);
    expect(isUnlocked("rogue", none)).toBe(false);
    expect(isUnlocked("rogue", { best: 5, damage: 0 })).toBe(true);
    expect(isUnlocked("alchemist", { best: 10, damage: 0 })).toBe(false);
    expect(isUnlocked("alchemist", { best: 11, damage: 0 })).toBe(true);
    expect(isUnlocked("berserker", { best: 30, damage: 9999 })).toBe(false);
    expect(isUnlocked("berserker", { best: 0, damage: 10000 })).toBe(true);
  });

  it("names the classes a run unlocked", () => {
    expect(
      newlyUnlocked({ best: 4, damage: 0 }, { best: 11, damage: 2000 }),
    ).toEqual(["rogue", "alchemist"]);
    expect(
      newlyUnlocked({ best: 11, damage: 0 }, { best: 12, damage: 0 }),
    ).toEqual([]);
  });

  it("shows how close a locked class is", () => {
    expect(unlockProgress("rogue", { best: 3, damage: 0 })).toBe(
      "Deepest so far: floor 3",
    );
    expect(unlockProgress("berserker", { best: 0, damage: 4321 })).toBe(
      "4,321 / 10,000 dealt",
    );
  });
});

describe("class traits", () => {
  it("gives +50% power on the class's own tile", () => {
    const knight: Hero = { ...newHero(), cls: "knight" };
    expect(effectsOfWave(wave("shield", 4), knight).armour).toBe(
      4 * CLASS_FOCUS,
    );
    expect(effectsOfWave(wave("sword", 3), knight).damage).toBe(6);
    const berserker: Hero = { ...newHero(), cls: "berserker" };
    expect(effectsOfWave(wave("sword", 3), berserker).damage).toBe(9);
  });

  it("starts each fight with the class's armour, plus Thick Skin", () => {
    const knight: Hero = { ...newHero(), cls: "knight" };
    expect(startingArmour(knight)).toBe(CLASSES.knight.armour);
    expect(startingArmour({ ...knight, skills: { thickskin: 1 } })).toBe(
      CLASSES.knight.armour + 4,
    );
    expect(newFight(1, DUMMY, knight).hero.armour).toBe(CLASSES.knight.armour);
  });
});

describe("Knight: Riposte", () => {
  it("strikes back for a share of what armour blocked", () => {
    const hero: Hero = { ...newHero(), cls: "knight", skills: { riposte: 2 } };
    const f0 = newFight(3, DUMMY, hero);
    const f: FightState = { ...f0, hero: { ...f0.hero, armour: 50 } };
    const r = firstMove(f);
    expect(r.attack!.blocked).toBe(DUMMY.damage);
    expect(r.attack!.riposte).toBe(Math.round(DUMMY.damage * RIPOSTE[1]));
    expect(r.state.monster.hp).toBe(
      DUMMY.maxHp - r.total.damage - r.attack!.riposte,
    );
    // Half of the armour the hit didn't use is kept.
    const left = 50 + r.total.armour - DUMMY.damage;
    expect(r.state.hero.armour).toBe(Math.floor(left * RIPOSTE_KEEP[1]));
  });

  it("heals a share of what the armour blocked", () => {
    const hero: Hero = {
      ...newHero(),
      hp: 10,
      cls: "knight",
      skills: { riposte: 3 },
    };
    const f0 = newFight(3, DUMMY, hero);
    const r = firstMove({ ...f0, hero: { ...f0.hero, armour: 50 } });
    const mended = Math.round(DUMMY.damage * RIPOSTE_HEAL[2]);
    expect(r.attack!.mended).toBe(mended);
    expect(r.state.hero.hp).toBe(
      Math.min(hero.maxHp, 10 + r.total.heal) + mended,
    );
  });

  it("can finish the monster off", () => {
    const hero: Hero = { ...newHero(), cls: "knight", skills: { riposte: 3 } };
    const f0 = newFight(3, { ...DUMMY, maxHp: 100 }, hero);
    const r0 = firstMove({ ...f0, hero: { ...f0.hero, armour: 50 } });
    // Whatever the move did, a monster on 1 health falls to the riposte.
    const f: FightState = {
      ...f0,
      hero: { ...f0.hero, armour: 50 },
      monster: { ...f0.monster, hp: r0.total.damage + 1 },
    };
    const r = firstMove(f);
    expect(r.attack!.riposte).toBe(1);
    expect(r.state.status).toBe("won");
  });
});

describe("Rogue", () => {
  it("Backstab primes the next move's swords, then wears off", () => {
    const hero = full({ ...newHero(), cls: "rogue", skills: { backstab: 1 } });
    const f = newFight(5, DUMMY, hero);
    const fired = fireSkill(f, "backstab");
    if (!fired.ok) throw new Error("expected Backstab to fire");
    expect(fired.state.hero.primed).toBe(BACKSTAB[0]);
    expect(swordFactor(fired.state.hero)).toBe(BACKSTAB[0]);
    expect(effectsOfWave(wave("sword", 3), fired.state.hero).damage).toBe(
      3 * 2 * BACKSTAB[0],
    );
    expect(firstMove(fired.state).state.hero.primed).toBeUndefined();
  });

  it("Poison eats a share of the monster's health after every move", () => {
    const hero: Hero = { ...newHero(), cls: "rogue", skills: { poison: 3 } };
    const r = firstMove(newFight(5, DUMMY, hero));
    expect(r.poison).toBe(Math.round(DUMMY.maxHp * POISON[2]));
    expect(r.state.monster.hp).toBe(DUMMY.maxHp - r.total.damage - r.poison);
  });
});

describe("Alchemist", () => {
  it("plantBomb turns a tile into a bomb of the same suit", () => {
    const game = newGame(2);
    const cell = { row: 3, col: 4 };
    const next = plantBomb(game, cell)!;
    const before = game.board.tiles[3 * 8 + 4]!;
    expect(next.board.tiles[3 * 8 + 4]).toEqual({ ...before, kind: "bomb" });
    expect(game.board.tiles[3 * 8 + 4]).toEqual(before); // pure
    expect(plantBomb(next, cell)).toBeNull();
    expect(plantBomb(game, { row: 9, col: 0 })).toBeNull();
  });

  it("Firebomb needs a target, plants a bomb there and burns", () => {
    const hero = full({
      ...newHero(),
      cls: "alchemist",
      skills: { firebomb: 2 },
    });
    const f = newFight(8, DUMMY, hero);
    expect(fireSkill(f, "firebomb")).toEqual({
      ok: false,
      reason: "needs-target",
    });
    const r = fireSkill(f, "firebomb", { row: 0, col: 0 });
    if (!r.ok) throw new Error("expected Firebomb to fire");
    expect(r.planted).toEqual({ row: 0, col: 0 });
    expect(r.state.game.board.tiles[0]!.kind).toBe("bomb");
    expect(r.damage).toBe(Math.round(DUMMY.maxHp * 0.08));
    expect(r.state.hero.charge?.firebomb).toBe(0);
  });

  it("Volatile Mix makes every bomb hit harder", () => {
    const hero: Hero = { ...newHero(), skills: { volatile: 2 } };
    expect(effectsOfWave(wave("coin", 3, 2), hero).damage).toBe(
      2 * (BOMB_DAMAGE + VOLATILE[1]),
    );
  });
});

describe("Berserker", () => {
  it("Rage: swords hit harder for each quarter of health missing", () => {
    const base: Hero = { ...newHero(), maxHp: 40, skills: { rage: 1 } };
    expect(swordFactor({ ...base, hp: 40 })).toBe(1);
    expect(swordFactor({ ...base, hp: 30 })).toBeCloseTo(1 + RAGE[0]);
    expect(swordFactor({ ...base, hp: 5 })).toBeCloseTo(1 + 3 * RAGE[0]);
  });

  it("Bloodlust heals a share of the damage dealt", () => {
    const hero: Hero = { ...newHero(), skills: { bloodlust: 3 } };
    const fx = effectsOfWave(wave("sword", 5), hero);
    expect(fx.damage).toBe(10);
    expect(fx.heal).toBe(Math.round(10 * BLOODLUST[2]));
  });
});
