import { describe, expect, it } from "vitest";
import { newHero } from "../fight";
import {
  FLOORS,
  applyLoot,
  chooseLoot,
  drawLoot,
  endFight,
  floorSeed,
  isBossFloor,
  monsterForFloor,
  newRun,
} from "./run";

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
  it("starts on floor 1 with a fresh hero", () => {
    expect(newRun(1)).toMatchObject({
      floor: 1,
      stage: "fight",
      hero: newHero(),
    });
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
