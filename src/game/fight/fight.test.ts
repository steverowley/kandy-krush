import { describe, expect, it } from "vitest";
import { findValidMoves, type CascadeStep, type Suit } from "../engine";
import {
  BOMB_DAMAGE,
  WORST_BLOW,
  effectsOfWave,
  limits,
  newFight,
  newHero,
  playTurn,
  waveFactor,
  type FightState,
} from "./fight";
import { MONSTERS, type MonsterKind } from "./monsters";

const TEST_MONSTER: MonsterKind = {
  id: "rat",
  name: "Test Rat",
  maxHp: 500,
  damage: 7,
  every: 1,
};

/** A wave with one match group of `n` tiles of `suit`. */
const wave = (suit: Suit, n: number, depth = 1, bombBlasts = 0) =>
  ({
    depth,
    matches: [
      {
        suit,
        cells: Array.from({ length: n }, (_, col) => ({ row: 0, col })),
      },
    ],
    bombBlasts,
  }) as unknown as CascadeStep;

const firstMove = (s: FightState) => findValidMoves(s.game.board)[0]!;

describe("effectsOfWave", () => {
  it("turns each tile type into its action", () => {
    expect(effectsOfWave(wave("sword", 3))).toEqual({
      damage: 6,
      armour: 0,
      heal: 0,
      gold: 0,
    });
    expect(effectsOfWave(wave("shield", 4)).armour).toBe(4);
    expect(effectsOfWave(wave("potion", 3)).heal).toBe(3);
    expect(effectsOfWave(wave("coin", 5)).gold).toBe(5);
  });

  it("hits harder on deeper waves and when bombs go off", () => {
    expect(waveFactor(1)).toBe(1);
    expect(waveFactor(3)).toBe(1.5);
    expect(effectsOfWave(wave("sword", 3, 3)).damage).toBe(9);
    expect(effectsOfWave(wave("shield", 3, 1, 2)).damage).toBe(2 * BOMB_DAMAGE);
  });

  it("adds the hero's tile bonuses", () => {
    const hero = { ...newHero(), bonus: { sword: 1 } };
    expect(effectsOfWave(wave("sword", 3), hero).damage).toBe(9);
    expect(effectsOfWave(wave("potion", 3), hero).heal).toBe(3);
  });
});

describe("newFight", () => {
  it("is the same fight for the same seed", () => {
    expect(newFight(9)).toEqual(newFight(9));
  });

  it("carries a hero over, minus their armour", () => {
    const hero = {
      hp: 12,
      maxHp: 50,
      armour: 9,
      gold: 30,
      bonus: { sword: 1 },
    };
    expect(newFight(9, TEST_MONSTER, hero).hero).toEqual({
      ...hero,
      armour: 0,
    });
  });

  it("starts the hero at full health and the monster unhurt", () => {
    const f = newFight(3);
    expect(f.status).toBe("fighting");
    expect(f.hero.hp).toBe(f.hero.maxHp);
    expect(MONSTERS.map((m) => m.id)).toContain(f.monster.id);
    expect(f.monster.hp).toBe(f.monster.maxHp);
    expect(f.monster.countdown).toBe(f.monster.every);
  });
});

describe("playTurn", () => {
  it("refuses a swap that makes no match, and changes nothing", () => {
    const f = newFight(1, TEST_MONSTER);
    const r = playTurn(f, { row: 0, col: 0 }, { row: 5, col: 5 });
    expect(r).toEqual({ ok: false, reason: "not-adjacent" });
  });

  it("applies the move's effects, then the monster strikes through armour", () => {
    const f = newFight(1, TEST_MONSTER);
    f.hero.hp = 30;
    f.hero.armour = 2;
    const [a, b] = firstMove(f);
    const r = playTurn(f, a, b);
    if (!r.ok) throw new Error("expected a valid move");

    const sum = (k: keyof typeof r.total) =>
      r.waves.reduce((n, w) => n + w[k], 0);
    expect(r.total.damage).toBe(sum("damage"));
    expect(r.state.monster.hp).toBe(500 - r.total.damage);

    const armour = 2 + r.total.armour;
    const blocked = Math.min(armour, 7);
    expect(r.attack).toEqual({
      damage: 7,
      blocked,
      taken: 7 - blocked,
      riposte: 0,
      mended: 0,
    });
    expect(r.state.hero.armour).toBe(0); // armour breaks once struck
    expect(r.state.hero.hp).toBe(
      Math.min(40, 30 + r.total.heal) - (7 - blocked),
    );
    expect(r.state.hero.gold).toBe(r.total.gold);
    expect(r.state.monster.countdown).toBe(1);
    // The input state is untouched.
    expect(f.hero.hp).toBe(30);
  });

  it("only attacks when the countdown runs out", () => {
    const f = newFight(1, { ...TEST_MONSTER, every: 3 });
    const [a, b] = firstMove(f);
    const r = playTurn(f, a, b);
    if (!r.ok) throw new Error("expected a valid move");
    expect(r.attack).toBeUndefined();
    expect(r.state.monster.countdown).toBe(2);
  });

  it("wins when the monster's health hits zero, with no attack back", () => {
    const f = newFight(1, { ...TEST_MONSTER, maxHp: 1 });
    // Any match does at least 1 damage only if it has swords or bombs, so
    // play until one does.
    let state = f;
    for (let i = 0; i < 50 && state.status === "fighting"; i++) {
      const [a, b] = firstMove(state);
      const r = playTurn(state, a, b);
      if (!r.ok) throw new Error("expected a valid move");
      if (r.total.damage > 0) {
        expect(r.state.status).toBe("won");
        expect(r.attack).toBeUndefined();
      }
      state = { ...r.state, hero: { ...r.state.hero, hp: 40 } };
    }
    expect(state.status).toBe("won");
    expect(playTurn(state, { row: 0, col: 0 }, { row: 0, col: 1 })).toEqual({
      ok: false,
      reason: "over",
    });
  });

  it("never kills a healthy hero in one blow", () => {
    const f = newFight(1, { ...TEST_MONSTER, damage: 99999 });
    const [a, b] = firstMove(f);
    const r = playTurn(f, a, b);
    if (!r.ok) throw new Error("expected a valid move");
    expect(r.attack!.taken).toBe(40 * WORST_BLOW);
    expect(r.state.status).toBe("fighting");
  });

  it("limits what one move can heal and block, but not its damage", () => {
    const f = newFight(1, { ...TEST_MONSTER, every: 9 });
    f.hero = { ...f.hero, hp: 1, bonus: { potion: 50, shield: 50, sword: 50 } };
    const most = limits(f.hero);
    let healed = 0;
    let gained = 0;
    for (const [a, b] of findValidMoves(f.game.board)) {
      const r = playTurn(f, a, b);
      if (!r.ok) throw new Error("expected a valid move");
      healed = Math.max(healed, r.total.heal);
      gained = Math.max(gained, r.total.armour);
      expect(r.state.hero.armour).toBeLessThanOrEqual(most.armour);
    }
    expect(healed).toBe(most.heal);
    expect(gained).toBe(most.gain);
  });

  it("loses when the hero's health hits zero", () => {
    const f = newFight(1, { ...TEST_MONSTER, damage: 999 });
    f.hero.hp = 10;
    const [a, b] = firstMove(f);
    const r = playTurn(f, a, b);
    if (!r.ok) throw new Error("expected a valid move");
    expect(r.state.status).toBe("lost");
    expect(r.state.hero.hp).toBe(0);
  });
});
