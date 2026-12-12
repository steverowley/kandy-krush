import { createRng, nextInt, pick } from "../engine/rng";
import type { Suit } from "../engine";
import { MONSTERS, type Hero, type MonsterKind, newHero } from "../fight";

/**
 * The Descent: floor after floor of fights, one hero carried through.
 * Pure and JSON-safe. The fight itself is played elsewhere; the run only
 * hears how each one ended.
 *
 * Win a floor → pick one of three rewards → next floor.
 * Lose a floor → the run is over. Clear floor 30 → the run is won.
 */
export const FLOORS = 30;
export const BOSS_FLOORS = [10, 20, 30] as const;

export type Stage = "fight" | "loot" | "won" | "lost";

export type LootId = "draught" | "heart" | "whetstone" | "bulwark" | "herbs";

export type Loot = { id: LootId; name: string; text: string };

export type RunState = {
  seed: number;
  /** The floor being fought (or just cleared, while picking loot). */
  floor: number;
  hero: Hero;
  stage: Stage;
  /** The three rewards on offer while `stage` is "loot". */
  loot: Loot[];
};

const LOOT: Record<LootId, Loot> = {
  draught: {
    id: "draught",
    name: "Healing draught",
    text: "Heal half your health",
  },
  heart: { id: "heart", name: "Iron heart", text: "+10 max health, heal 10" },
  whetstone: { id: "whetstone", name: "Whetstone", text: "Swords +1 power" },
  bulwark: { id: "bulwark", name: "Bulwark", text: "Shields +1 power" },
  herbs: { id: "herbs", name: "Herb pouch", text: "Potions +1 power" },
};

/**
 * Each floor down, monsters gain 30% of their base health and 14% of
 * their base damage. Tuned so a sensible player usually falls between
 * floors 8 and 20 before level-ups, the merchant and gems arrive.
 */
export function scale(kind: MonsterKind, floor: number): MonsterKind {
  return {
    ...kind,
    maxHp: Math.round(kind.maxHp * (1 + 0.3 * (floor - 1))),
    damage: Math.round(kind.damage * (1 + 0.14 * (floor - 1))),
  };
}

const BOSSES: Record<(typeof BOSS_FLOORS)[number], MonsterKind> = {
  10: {
    id: "rat",
    name: "The Rat King",
    maxHp: 110,
    damage: 7,
    every: 1,
    boss: true,
  },
  20: {
    id: "slime",
    name: "The Elder Ooze",
    maxHp: 150,
    damage: 17,
    every: 3,
    boss: true,
  },
  30: {
    id: "skeleton",
    name: "The Bone Lord",
    maxHp: 140,
    damage: 22,
    every: 4,
    boss: true,
  },
};

export const isBossFloor = (floor: number): boolean =>
  (BOSS_FLOORS as readonly number[]).includes(floor);

/** Each floor's fight has its own seed, fixed by the run's seed. */
export function floorSeed(run: Pick<RunState, "seed" | "floor">): number {
  return (run.seed ^ Math.imul(run.floor, 0x9e3779b1)) >>> 0;
}

export function monsterForFloor(seed: number, floor: number): MonsterKind {
  const boss = isBossFloor(floor)
    ? BOSSES[floor as (typeof BOSS_FLOORS)[number]]
    : pick(createRng(floorSeed({ seed, floor }) ^ 0x5bd1e995), MONSTERS);
  return scale(boss, floor);
}

export function newRun(seed: number): RunState {
  return { seed, floor: 1, hero: newHero(), stage: "fight", loot: [] };
}

/** Three different rewards, fixed by the run's seed and floor. */
export function drawLoot(seed: number, floor: number): Loot[] {
  const rng = createRng(floorSeed({ seed, floor }) ^ 0x1b873593);
  const pool = Object.values(LOOT);
  const out: Loot[] = [];
  while (out.length < 3) {
    out.push(pool.splice(nextInt(rng, pool.length), 1)[0]!);
  }
  return out;
}

/** The floor's fight ended. `hero` is the hero as the fight left them. */
export function endFight(run: RunState, hero: Hero, won: boolean): RunState {
  const carried: Hero = { ...hero, armour: 0 };
  if (!won) return { ...run, hero: carried, stage: "lost", loot: [] };
  if (run.floor === FLOORS)
    return { ...run, hero: carried, stage: "won", loot: [] };
  return {
    ...run,
    hero: carried,
    stage: "loot",
    loot: drawLoot(run.seed, run.floor),
  };
}

function addBonus(hero: Hero, suit: Suit): Hero {
  const bonus = { ...hero.bonus };
  bonus[suit] = (bonus[suit] ?? 0) + 1;
  return { ...hero, bonus };
}

export function applyLoot(hero: Hero, id: LootId): Hero {
  switch (id) {
    case "draught":
      return {
        ...hero,
        hp: Math.min(hero.maxHp, hero.hp + Math.ceil(hero.maxHp / 2)),
      };
    case "heart":
      // hp ≤ maxHp, so hp + 10 never passes the new maximum.
      return { ...hero, maxHp: hero.maxHp + 10, hp: hero.hp + 10 };
    case "whetstone":
      return addBonus(hero, "sword");
    case "bulwark":
      return addBonus(hero, "shield");
    case "herbs":
      return addBonus(hero, "potion");
  }
}

/** Take one of the offered rewards and go down to the next floor. */
export function chooseLoot(run: RunState, id: LootId): RunState {
  if (run.stage !== "loot" || !run.loot.some((l) => l.id === id)) return run;
  return {
    ...run,
    hero: applyLoot(run.hero, id),
    floor: run.floor + 1,
    stage: "fight",
    loot: [],
  };
}
