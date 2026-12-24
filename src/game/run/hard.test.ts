import { describe, expect, it } from "vitest";
import { findValidMoves } from "../engine";
import { newFight, newHero, playTurn, type FightState } from "../fight";
import type { MonsterKind } from "../fight";
import {
  ELITE_FLOORS,
  buy,
  drawStock,
  heroFor,
  monsterForFloor,
  newRun,
  residentOf,
  scale,
  shopClosed,
  type RunState,
} from ".";

const BOSS: MonsterKind = {
  id: "slime",
  name: "Test Ooze",
  maxHp: 1000,
  damage: 10,
  every: 1,
  boss: true,
};

function move(f: FightState) {
  const [a, b] = findValidMoves(f.game.board)[0]!;
  const r = playTurn(f, a, b);
  if (!r.ok) throw new Error("expected a valid move");
  return r;
}

describe("bosses and elites", () => {
  it("gives every boss two abilities and every elite one", () => {
    for (const floor of [10, 20, 30])
      expect(monsterForFloor(1, floor).abilities).toHaveLength(2);
    for (const floor of ELITE_FLOORS) {
      const m = monsterForFloor(1, floor);
      expect(m.elite).toBe(true);
      expect(m.abilities).toHaveLength(1);
      const plain = scale(residentOf(1, floor), floor);
      expect(m.maxHp).toBeGreaterThan(plain.maxHp);
      expect(m.damage).toBeGreaterThan(plain.damage);
    }
    expect(monsterForFloor(1, 7).abilities).toBeUndefined();
  });

  it("Divide: heals and speeds up once, at half health", () => {
    const f0 = newFight(2, { ...BOSS, every: 3, abilities: ["divide"] });
    const f = { ...f0, monster: { ...f0.monster, hp: 500 } };
    const r = move(f);
    expect(r.state.monster.used).toEqual(["divide"]);
    expect(r.state.monster.every).toBe(2);
    expect(r.state.monster.hp).toBe(500 - r.total.damage + 250);
    expect(r.events[0]).toMatch(/splits/);
  });

  it("Bone Ward: soaks damage before health", () => {
    const f0 = newFight(2, { ...BOSS, every: 9, abilities: ["ward"] });
    const f = { ...f0, monster: { ...f0.monster, ward: 1000 } };
    const r = move(f);
    expect(r.state.monster.hp).toBe(1000);
    expect(r.warded).toBe(r.total.damage);
  });

  it("Swarm bites twice, Enrage hits harder when nearly dead", () => {
    const f0 = newFight(3, { ...BOSS, abilities: ["swarm"] }, newHero());
    expect(move(f0).attack).toMatchObject({ damage: 12, bites: 2 });
    const f1 = newFight(3, { ...BOSS, abilities: ["enrage"] }, newHero());
    const low = { ...f1, monster: { ...f1.monster, hp: 200 } };
    expect(move(low).attack!.damage).toBe(15);
  });

  it("Curse drains every skill's charge when it attacks", () => {
    const hero = {
      ...newHero(),
      skills: { fireball: 1 },
      charge: { fireball: 10 },
    } as const;
    const f = newFight(4, { ...BOSS, abilities: ["curse"] }, hero);
    const r = move(f);
    expect(r.attack!.drained).toBe(4);
    expect(r.state.hero.charge!.fireball).toBeLessThan(
      10 + 15, // whatever the move charged, 4 came off
    );
  });
});

describe("the merchant", () => {
  const shop = (cls: "knight" | "rogue"): RunState => ({
    ...newRun(5, undefined, cls),
    floor: 6,
    stage: "shop",
    stock: drawStock(99, 6),
    hero: { ...heroFor(cls), gold: 9999 },
  });

  it("sells one thing per visit", () => {
    const run = shop("knight");
    const once = buy(run, run.stock[0]!.id);
    expect(shopClosed(once)).toBe(true);
    expect(buy(once, run.stock[1]!.id)).toBe(once);
  });

  it("sells the Rogue two", () => {
    const run = shop("rogue");
    const twice = buy(buy(run, run.stock[0]!.id), run.stock[1]!.id);
    expect(twice.stock.filter((i) => i.sold)).toHaveLength(2);
    expect(shopClosed(twice)).toBe(true);
  });
});
