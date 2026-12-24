import { describe, expect, it } from "vitest";
import { CLASSES, SKILLS, newHero } from "../fight";
import {
  FLOORS,
  LEVEL_HP,
  chooseSkill,
  drawOffers,
  levelFor,
  chooseRelic,
  xpForLevel,
  applyLoot,
  chooseLoot,
  drawLoot,
  endFight,
  floorSeed,
  heroFor,
  isBossFloor,
  monsterForFloor,
  residentOf,
  newRun,
  type RunState,
} from "./run";

describe("residentOf", () => {
  it("deals everyone at a depth before anyone comes back", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const first = [1, 2, 3, 4, 5, 6].map((f) => residentOf(seed, f).id);
      expect(new Set(first).size).toBe(6);
      const crypt = [11, 12, 13, 14, 15].map((f) => residentOf(seed, f).id);
      expect(new Set(crypt).size).toBe(5);
    }
  });

  it("never sends the same monster twice running", () => {
    for (let seed = 1; seed <= 200; seed++) {
      let last = "";
      for (let f = 1; f <= 29; f++) {
        if (isBossFloor(f)) continue;
        const { id } = residentOf(seed, f);
        expect(id).not.toBe(last);
        last = id;
      }
    }
  });
});

describe("monsterForFloor", () => {
  it("is fixed by the seed and floor", () => {
    expect(monsterForFloor(7, 3)).toEqual(monsterForFloor(7, 3));
  });

  it("puts bosses on floors 10, 20 and 30 only", () => {
    for (let floor = 1; floor <= FLOORS; floor++) {
      expect(Boolean(monsterForFloor(1, floor).boss)).toBe(isBossFloor(floor));
    }
    expect(monsterForFloor(1, 10).name).toBe("The Rat King");
    expect(monsterForFloor(1, 30).name).toBe("The Bone Lord");
  });

  it("gets tougher further down", () => {
    const rat = (floor: number) => {
      for (let seed = 0; ; seed++) {
        const m = monsterForFloor(seed, floor);
        if (m.id === "rat") return m;
      }
    };
    expect(rat(1)).toMatchObject({ maxHp: 80, damage: 6 });
    expect(rat(5).maxHp).toBeGreaterThan(rat(1).maxHp);
    expect(rat(5).damage).toBeGreaterThan(rat(1).damage);
  });

  it("gives each floor its own fight seed", () => {
    expect(floorSeed({ seed: 1, floor: 1 })).not.toBe(
      floorSeed({ seed: 1, floor: 2 }),
    );
  });
});

describe("drawLoot", () => {
  it("offers three different rewards, fixed by seed and floor", () => {
    const loot = drawLoot(5, 2);
    expect(loot).toHaveLength(3);
    expect(new Set(loot.map((l) => l.id)).size).toBe(3);
    expect(drawLoot(5, 2)).toEqual(loot);
  });
});

describe("a run", () => {
  it("starts on floor 1 with a fresh hero of the chosen class", () => {
    expect(newRun(1)).toMatchObject({
      floor: 1,
      stage: "fight",
      hero: heroFor("knight"),
      damage: 0,
    });
    expect(newRun(1, undefined, "rogue").hero).toEqual({
      hp: CLASSES.rogue.maxHp,
      maxHp: CLASSES.rogue.maxHp,
      armour: 0,
      gold: 0,
      cls: "rogue",
      skills: { backstab: 1 },
      xp: 0,
      level: 1,
    });
  });

  it("adds up the damage dealt, win or lose", () => {
    const run = endFight(newRun(1), newHero(), true, 80);
    expect(run.damage).toBe(80);
    const next = chooseLoot(run, run.loot[0]!.id);
    expect(endFight(next, newHero(), false, 25).damage).toBe(105);
  });

  it("offers loot after a win, then goes down a floor", () => {
    const hurt = { ...newHero(), hp: 25, armour: 6, gold: 9 };
    const run = endFight(newRun(1), hurt, true);
    expect(run.stage).toBe("loot");
    expect(run.hero).toMatchObject({ hp: 25, gold: 9, armour: 0 });
    const next = chooseLoot(run, run.loot[0]!.id);
    expect(next).toMatchObject({ floor: 2, stage: "fight", loot: [] });
  });

  it("ignores a reward that isn't on offer", () => {
    const run = endFight(newRun(1), newHero(), true);
    const missing = (
      ["draught", "heart", "whetstone", "bulwark", "herbs"] as const
    ).find((id) => !run.loot.some((l) => l.id === id))!;
    expect(chooseLoot(run, missing)).toBe(run);
  });

  it("ends when the hero falls", () => {
    const run = endFight(newRun(1), { ...newHero(), hp: 0 }, false);
    expect(run.stage).toBe("lost");
  });

  it("is won by clearing the last floor", () => {
    const run = endFight({ ...newRun(1), floor: FLOORS }, newHero(), true);
    expect(run.stage).toBe("won");
  });
});

describe("applyLoot", () => {
  const hero = { ...newHero(), hp: 10 };

  it("heals half your health, up to the maximum", () => {
    expect(applyLoot(hero, "draught").hp).toBe(30);
    expect(applyLoot({ ...hero, hp: 35 }, "draught").hp).toBe(40);
  });

  it("raises max health and heals", () => {
    expect(applyLoot(hero, "heart")).toMatchObject({ maxHp: 50, hp: 20 });
  });

  it("stacks tile power bonuses", () => {
    const twice = applyLoot(applyLoot(hero, "whetstone"), "whetstone");
    expect(twice.bonus).toEqual({ sword: 2 });
  });
});

describe("experience", () => {
  it("needs 25 XP for level 2, then 16 more each level", () => {
    expect([2, 3, 4].map(xpForLevel)).toEqual([25, 66, 123]);
    expect(levelFor(0)).toBe(1);
    expect(levelFor(24)).toBe(1);
    expect(levelFor(25)).toBe(2);
    expect(levelFor(130)).toBe(4);
  });
});

describe("levelling up", () => {
  /** A run on `floor` at level 1. */
  const at = (floor: number): RunState => newRun(3) && { ...newRun(3), floor };
  /** A hero who has earned `xp` in the fight but not yet spent it. */
  const earned = (xp: number, hp = 40) => ({ ...newHero(), hp, xp, level: 1 });

  it("offers a skill for a level earned on the final move, then the rewards", () => {
    const run = endFight(at(2), earned(30, 20), true);
    expect(run).toMatchObject({ stage: "level", level: 2, pending: 1 });
    expect(run.hero).toMatchObject({ maxHp: 40 + LEVEL_HP, hp: 20 + LEVEL_HP });
    expect(run.offers).toHaveLength(3);
    expect(run.offers.every((o) => o.rank === 1)).toBe(true);

    const id = run.offers[0]!.id;
    const next = chooseSkill(run, id);
    expect(next.hero.skills).toEqual({ [id]: 1 });
    expect(next).toMatchObject({ stage: "loot", pending: 0, offers: [] });
    expect(next.loot).toHaveLength(3);
  });

  it("asks once per level gained", () => {
    const run = endFight(at(4), earned(70), true);
    expect(run).toMatchObject({ stage: "level", level: 3, pending: 2 });
    const second = chooseSkill(run, run.offers[0]!.id);
    expect(second).toMatchObject({ stage: "level", pending: 1 });
    const done = chooseSkill(second, second.offers[0]!.id);
    expect(done.stage).toBe("loot");
  });

  it("offers a relic after an elite or boss, before the rewards", () => {
    const run = endFight(at(5), newHero(), true);
    expect(run.stage).toBe("relic");
    expect(run.relicOffers).toHaveLength(3);
    const id = run.relicOffers![0]!;
    const next = chooseRelic(run, id);
    expect(next.hero.relics).toEqual([id]);
    expect(next.stage).toBe("loot");
    expect(endFight(at(6), newHero(), true).stage).toBe("loot");
    // Never a relic the hero already has.
    const owned = endFight(at(10), { ...newHero(), relics: [id] }, true);
    expect(owned.relicOffers).not.toContain(id);
  });

  it("offers upgrades for learned skills, never past rank III", () => {
    const hero = { ...newHero(), skills: { fireball: 3, mend: 2 } } as const;
    for (let level = 2; level < 12; level++) {
      const offers = drawOffers(1, 4, level, hero);
      expect(offers.some((o) => o.id === "fireball")).toBe(false);
      const mend = offers.find((o) => o.id === "mend");
      if (mend) expect(mend.rank).toBe(3);
    }
  });

  it("offers each class its own skills, and no other class's", () => {
    const classOf = (id: keyof typeof SKILLS) => SKILLS[id].cls;
    for (const cls of ["knight", "rogue", "alchemist", "berserker"] as const) {
      const seen = new Set<string>();
      for (let level = 2; level < 40; level++)
        for (const o of drawOffers(level, 4, level, heroFor(cls)))
          seen.add(o.id);
      for (const id of seen)
        expect([undefined, cls]).toContain(classOf(id as keyof typeof SKILLS));
      const own = Object.values(SKILLS).filter((s) => s.cls === cls);
      for (const s of own) expect(seen.has(s.id)).toBe(true);
    }
    // A hero with no class (a quick fight) only sees the shared skills.
    for (let level = 2; level < 20; level++)
      for (const o of drawOffers(level, 4, level, newHero()))
        expect(classOf(o.id)).toBeUndefined();
  });

  it("skips to the rewards once every skill is maxed", () => {
    const skills = {
      fireball: 3,
      bash: 3,
      mend: 3,
      smoke: 3,
      thickskin: 3,
      secondwind: 3,
    } as const;
    const run = endFight(at(2), { ...earned(30), skills }, true);
    expect(run.stage).toBe("loot");
  });

  it("ignores a skill that isn't on offer", () => {
    const run = endFight(at(2), earned(30), true);
    const missing = (
      ["fireball", "bash", "mend", "smoke", "thickskin", "secondwind"] as const
    ).find((id) => !run.offers.some((o) => o.id === id))!;
    expect(chooseSkill(run, missing)).toBe(run);
  });

  it("heals with Second Wind after a win", () => {
    const hero = { ...newHero(), hp: 10, skills: { secondwind: 1 } } as const;
    const run = endFight(newRun(1), hero, true);
    expect(run.hero.hp).toBe(14);
  });
});
