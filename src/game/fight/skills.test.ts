import { describe, expect, it } from "vitest";
import { findValidMoves } from "../engine";
import { newFight, newHero, playTurn, type Hero } from "./fight";
import type { MonsterKind } from "./monsters";
import {
  SKILLS,
  activeSkills,
  chargeSkills,
  fireSkill,
  floorHeal,
  isReady,
  startingArmour,
} from "./skills";

const OGRE: MonsterKind = {
  id: "skeleton",
  name: "Test Ogre",
  maxHp: 200,
  damage: 9,
  every: 3,
};

const charged = (skills: Hero["skills"], extra: Partial<Hero> = {}): Hero => {
  const hero: Hero = { ...newHero(), skills, ...extra };
  // One move half-fills a skill at most, so this takes two.
  const all = { sword: 99, shield: 99, potion: 99, coin: 99 };
  return chargeSkills(chargeSkills(hero, all), all);
};

describe("charging", () => {
  it("fills each active skill from its own tile, half at most per move", () => {
    const once = chargeSkills(
      { ...newHero(), skills: { fireball: 1, mend: 1, thickskin: 1 } },
      { sword: 4, potion: 30 },
    );
    expect(once.charge).toEqual({ fireball: 4, mend: SKILLS.mend.cost / 2 });
    expect(isReady(once, "mend")).toBe(false);
    const hero = chargeSkills(once, { potion: 30 });
    expect(hero.charge).toEqual({ fireball: 4, mend: SKILLS.mend.cost });
    expect(isReady(hero, "fireball")).toBe(false);
    expect(isReady(hero, "mend")).toBe(true);
  });

  it("lists only learned active skills", () => {
    const hero = { ...newHero(), skills: { smoke: 1, thickskin: 2 } } as Hero;
    expect(activeSkills(hero).map((s) => s.id)).toEqual(["smoke"]);
  });

  it("charges as the hero matches tiles in a fight", () => {
    const hero: Hero = {
      ...newHero(),
      skills: { fireball: 1, bash: 1, mend: 1, smoke: 1 },
    };
    const f = newFight(4, OGRE, hero);
    const [a, b] = findValidMoves(f.game.board)[0]!;
    const r = playTurn(f, a, b);
    if (!r.ok) throw new Error("expected a valid move");
    const tiles: Record<string, number> = {};
    for (const g of r.steps.flatMap((s) => s.matches))
      tiles[g.suit] = (tiles[g.suit] ?? 0) + g.cells.length;
    for (const skill of activeSkills(hero)) {
      expect(r.state.hero.charge?.[skill.id] ?? 0).toBe(
        Math.min(Math.ceil(skill.cost / 2), tiles[skill.suit] ?? 0),
      );
    }
  });
});

describe("fireSkill", () => {
  it("Fireball burns a share of the monster's max health", () => {
    const f = newFight(1, OGRE, charged({ fireball: 3 }));
    const r = fireSkill(f, "fireball");
    if (!r.ok) throw new Error("expected the skill to fire");
    expect(r.damage).toBe(60);
    expect(r.state.monster.hp).toBe(140);
    expect(r.state.hero.charge?.fireball).toBe(0);
    expect(isReady(r.state.hero, "fireball")).toBe(false);
  });

  it("Shield Bash spends your armour for a hit that grows with the monster", () => {
    const f = newFight(1, OGRE, charged({ bash: 2 }));
    f.hero.armour = 10;
    const r = fireSkill(f, "bash");
    if (!r.ok) throw new Error("expected the skill to fire");
    // 4 × 10 armour + 9% of 200.
    expect(r.damage).toBe(40 + 18);
    expect(r.state.hero.armour).toBe(0);
  });

  it("Mend heals, but not past max health", () => {
    const f = newFight(1, OGRE, charged({ mend: 1 }, { hp: 35 }));
    const r = fireSkill(f, "mend");
    if (!r.ok) throw new Error("expected the skill to fire");
    expect(r.heal).toBe(5);
    expect(r.state.hero.hp).toBe(40);
  });

  it("Smoke Bomb delays the next attack without using a move", () => {
    const f = newFight(1, OGRE, charged({ smoke: 1 }));
    const r = fireSkill(f, "smoke");
    if (!r.ok) throw new Error("expected the skill to fire");
    expect(r.delay).toBe(1);
    expect(r.state.monster.countdown).toBe(OGRE.every + 1);
    expect(r.state.game).toBe(f.game);
  });

  it("Smoke Bomb only works once on each attack", () => {
    const f = newFight(1, { ...OGRE, every: 1 }, charged({ smoke: 1 }));
    const r = fireSkill(f, "smoke");
    if (!r.ok) throw new Error("expected the skill to fire");
    let state = {
      ...r.state,
      hero: { ...r.state.hero, charge: { smoke: SKILLS.smoke.cost } },
    };
    expect(isReady(state.hero, "smoke")).toBe(false);
    for (let i = 0; i < 2; i++) {
      const [a, b] = findValidMoves(state.game.board)[0]!;
      const t = playTurn(state, a, b);
      if (!t.ok) throw new Error("expected a valid move");
      state = t.state as typeof state;
    }
    // It has attacked since, so the smoke works again.
    expect(isReady(state.hero, "smoke")).toBe(true);
  });

  it("wins the fight when it finishes the monster", () => {
    const f = newFight(1, { ...OGRE, maxHp: 10 }, charged({ fireball: 1 }));
    f.monster.hp = 1;
    const r = fireSkill(f, "fireball");
    expect(r.ok && r.state.status).toBe("won");
  });

  it("refuses an uncharged, unlearned or passive skill", () => {
    const f = newFight(1, OGRE, { ...newHero(), skills: { fireball: 1 } });
    expect(fireSkill(f, "fireball")).toEqual({
      ok: false,
      reason: "not-ready",
    });
    expect(fireSkill(f, "mend")).toEqual({ ok: false, reason: "not-ready" });
    const g = newFight(1, OGRE, charged({ thickskin: 1 }));
    expect(fireSkill(g, "thickskin")).toEqual({
      ok: false,
      reason: "not-ready",
    });
  });
});

describe("passives", () => {
  it("Thick Skin starts each fight with armour", () => {
    const hero: Hero = { ...newHero(), skills: { thickskin: 2 } };
    expect(startingArmour(hero)).toBe(8);
    expect(newFight(1, OGRE, hero).hero.armour).toBe(8);
  });

  it("Second Wind heals after a floor", () => {
    expect(floorHeal({ ...newHero(), skills: { secondwind: 3 } })).toBe(10);
    expect(floorHeal(newHero())).toBe(0);
  });
});
