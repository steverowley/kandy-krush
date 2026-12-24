import { createRng, nextInt, pick } from "../engine/rng";
import {
  CLASSES,
  ELITE_ABILITIES,
  LEVEL_HP,
  RELIC_IDS,
  levelFor,
  pickOffers,
  xpForLevel,
  type RelicId,
  type SkillOffer,
  ELITE_PREFIX,
  MONSTERS,
  RESIDENTS,
  floorHeal,
  type ClassId,
  type Hero,
  type MonsterKind,
  type SkillId,
} from "../fight";
import { emptyMeta, gemsFor, perksOf, type Meta } from "../meta";
import {
  addBonus,
  applyWare,
  drawStock,
  isShopFloor,
  type StockItem,
  type WareId,
} from "./shop";

/**
 * The Descent: floor after floor of fights, one hero carried through.
 * Pure and JSON-safe. The fight itself is played elsewhere; the run only
 * hears how each one ended.
 *
 * Win a floor → earn XP (level up: pick a skill) → pick one of three
 * rewards → every third floor, visit the merchant → next floor.
 * Lose a floor → the run is over. Clear floor 30 → the run is won.
 */
export const FLOORS = 30;
export const BOSS_FLOORS = [10, 20, 30] as const;
/** Elites: a tougher monster with one ability, halfway to each boss. */
export const ELITE_FLOORS = [5, 15, 25] as const;

export type Stage =
  | "fight"
  | "level"
  | "relic"
  | "loot"
  | "shop"
  | "won"
  | "lost";

export type LootId = "draught" | "heart" | "whetstone" | "bulwark" | "herbs";

export type Loot = { id: LootId; name: string; text: string };

export { LEVEL_HP, levelFor, xpForLevel, type SkillOffer };

export type RunState = {
  seed: number;
  /** The floor being fought (or just cleared, while picking loot). */
  floor: number;
  hero: Hero;
  stage: Stage;
  /** The three rewards on offer while `stage` is "loot". */
  loot: Loot[];
  /** Experience earned this run. */
  xp: number;
  level: number;
  /** Level-ups still to choose a skill for. */
  pending: number;
  /** The skills on offer while `stage` is "level". */
  offers: SkillOffer[];
  /** The merchant's wares while `stage` is "shop". */
  stock: StockItem[];
  /** XP multiplier from permanent upgrades. */
  xpRate: number;
  /** Damage dealt to monsters this run, for class unlocks. */
  damage: number;
  /** Moves made this run: the leaderboard tie-break (fewer is better). */
  moves?: number;
  /** An elite or boss fell: a relic pick comes before the rewards. */
  relicDue?: boolean;
  /** The relics on offer while `stage` is "relic". */
  relicOffers?: RelicId[];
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
 * How much tougher monsters get, floor by floor. Health and damage grow
 * steadily (the first number) and then faster and faster (the second),
 * so the deep floors keep up with a hero whose skills have stacked up.
 */
export const GROWTH = {
  hp: [0.45, 0.01],
  damage: [0.2, 0.025],
} as const;

const grow = ([steady, curve]: readonly [number, number], floor: number) =>
  1 + steady * (floor - 1) + curve * (floor - 1) ** 2;

/**
 * The dungeon keeps pace with the hero. A relic multiplies what a move can
 * do, so monsters take a step up after each floor that gives one (5, 10,
 * 15, 20, 25); otherwise every relic makes the next five floors a stroll.
 * One number for each five floors, on top of GROWTH.
 */
export const TIERS = {
  hp: [1, 5, 30, 90, 110, 130],
  damage: [1, 1.1, 3, 3.2, 3, 2.4],
};

const tier = (steps: readonly number[], floor: number) =>
  steps[Math.min(steps.length - 1, Math.floor((floor - 1) / 5))]!;

export function scale(kind: MonsterKind, floor: number): MonsterKind {
  const baseHp = Math.round(kind.maxHp * grow(GROWTH.hp, floor));
  return {
    ...kind,
    maxHp: Math.round(baseHp * tier(TIERS.hp, floor)),
    // Skills that hit for a share of health use this, so the surge has
    // to be beaten with real damage.
    baseHp,
    damage: Math.round(
      kind.damage * grow(GROWTH.damage, floor) * tier(TIERS.damage, floor),
    ),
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
    abilities: ["swarm", "regen"],
  },
  20: {
    id: "slime",
    name: "The Elder Ooze",
    maxHp: 150,
    damage: 17,
    every: 3,
    boss: true,
    abilities: ["divide", "regen"],
  },
  30: {
    id: "skeleton",
    name: "The Bone Lord",
    maxHp: 140,
    damage: 22,
    every: 4,
    boss: true,
    abilities: ["ward", "enrage"],
  },
};

export const isBossFloor = (floor: number): boolean =>
  (BOSS_FLOORS as readonly number[]).includes(floor);

export const isEliteFloor = (floor: number): boolean =>
  (ELITE_FLOORS as readonly number[]).includes(floor);

/** Elites have more health and hit a little harder than their kind. */
export const ELITE_HP = 1.6;
export const ELITE_DAMAGE = 1.15;

/** Each floor's fight has its own seed, fixed by the run's seed. */
export function floorSeed(run: Pick<RunState, "seed" | "floor">): number {
  return (run.seed ^ Math.imul(run.floor, 0x9e3779b1)) >>> 0;
}

/**
 * Who waits on an ordinary floor. Monsters are dealt like a shuffled deck:
 * everyone who lives at this depth turns up once before anyone comes back,
 * and never twice running, even across a reshuffle or a new depth.
 */
export function residentOf(seed: number, floor: number): MonsterKind {
  let last = "";
  let dealt = "";
  for (let depth = 0; depth <= Math.floor((floor - 1) / 10); depth++) {
    const home = RESIDENTS[Math.min(depth, RESIDENTS.length - 1)]!;
    const rng = createRng(
      (seed ^ Math.imul(depth + 1, 0x9e3779b1) ^ 0x5bd1e995) >>> 0,
    );
    const deck: string[] = [];
    for (let f = depth * 10 + 1; f <= Math.min(floor, depth * 10 + 9); f++) {
      if (deck.length === 0) {
        const pool = [...home];
        while (pool.length > 0)
          deck.push(pool.splice(nextInt(rng, pool.length), 1)[0]!);
        if (deck[0] === last) deck.push(deck.shift()!);
      }
      dealt = deck.shift()!;
      last = dealt;
    }
  }
  return MONSTERS.find((m) => m.id === dealt)!;
}

export function monsterForFloor(seed: number, floor: number): MonsterKind {
  if (isBossFloor(floor))
    return scale(BOSSES[floor as (typeof BOSS_FLOORS)[number]], floor);
  const rng = createRng(floorSeed({ seed, floor }) ^ 0x5bd1e995);
  const kind = residentOf(seed, floor);
  if (!isEliteFloor(floor)) return scale(kind, floor);
  const ability = pick(rng, ELITE_ABILITIES);
  return scale(
    {
      ...kind,
      name: `${ELITE_PREFIX[ability]} ${kind.name}`,
      maxHp: Math.round(kind.maxHp * ELITE_HP),
      damage: Math.round(kind.damage * ELITE_DAMAGE),
      elite: true,
      abilities: [ability],
    },
    floor,
  );
}

/** A class's hero at the start of a run, before any upgrades. */
export function heroFor(cls: ClassId): Hero {
  const c = CLASSES[cls];
  return {
    hp: c.maxHp,
    maxHp: c.maxHp,
    armour: 0,
    gold: 0,
    cls,
    skills: { [c.skill]: 1 },
  };
}

/**
 * A fresh run as `cls`, starting with any permanent upgrades bought
 * with gems.
 */
export function newRun(
  seed: number,
  meta: Meta = emptyMeta(),
  cls: ClassId = "knight",
): RunState {
  const perks = perksOf(meta);
  const base = heroFor(cls);
  const hero = {
    ...base,
    maxHp: base.maxHp + perks.maxHp,
    hp: base.hp + perks.maxHp,
    gold: perks.gold,
    xp: 0,
    level: 1,
    ...(perks.xpRate !== 1 ? { xpRate: perks.xpRate } : {}),
    ...(perks.swordBonus ? { bonus: { sword: perks.swordBonus } } : {}),
  };
  return {
    seed,
    floor: 1,
    hero,
    stage: "fight",
    loot: [],
    xp: 0,
    level: 1,
    pending: 0,
    offers: [],
    stock: [],
    xpRate: perks.xpRate,
    damage: 0,
  };
}

/**
 * Up to three skills to learn or upgrade, fixed by the run's seed, the
 * floor and which level-up this is: the shared skills and the hero's
 * class's own. Empty once every one is maxed.
 */
export function drawOffers(
  seed: number,
  floor: number,
  level: number,
  hero: Hero,
): SkillOffer[] {
  return pickOffers(
    (floorSeed({ seed, floor }) ^ Math.imul(level, 0x85ebca6b)) >>> 0,
    hero,
  );
}

/** Three relics the hero doesn't have yet, fixed by the run's seed and floor. */
export function drawRelics(seed: number, floor: number, hero: Hero): RelicId[] {
  const rng = createRng(floorSeed({ seed, floor }) ^ 0x68e31da4);
  const pool = RELIC_IDS.filter((id) => !hero.relics?.includes(id));
  const out: RelicId[] = [];
  while (out.length < 3 && pool.length > 0)
    out.push(pool.splice(nextInt(rng, pool.length), 1)[0]!);
  return out;
}

/** Take one of the offered relics, then the rewards. */
export function chooseRelic(run: RunState, id: RelicId): RunState {
  if (run.stage !== "relic" || !run.relicOffers?.includes(id)) return run;
  return nextChoice({
    ...run,
    relicDue: false,
    relicOffers: [],
    hero: { ...run.hero, relics: [...(run.hero.relics ?? []), id] },
  });
}

/** After any level-ups are chosen: the rewards, or on to the next one. */
function nextChoice(run: RunState): RunState {
  if (run.pending > 0) {
    const level = run.level - run.pending + 1;
    const offers = drawOffers(run.seed, run.floor, level, run.hero);
    if (offers.length > 0) return { ...run, stage: "level", offers };
  }
  if (run.relicDue) {
    const relicOffers = drawRelics(run.seed, run.floor, run.hero);
    if (relicOffers.length > 0)
      return { ...run, stage: "relic", pending: 0, offers: [], relicOffers };
  }
  return {
    ...run,
    stage: "loot",
    pending: 0,
    offers: [],
    loot: drawLoot(run.seed, run.floor),
  };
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

/**
 * The floor's fight ended. `hero` is the hero as the fight left them;
 * `dealt` is the damage they did to the monster, `moves` the moves made.
 */
export function endFight(
  run: RunState,
  hero: Hero,
  won: boolean,
  dealt = 0,
  moves = 0,
): RunState {
  const carried: Hero = { ...hero, armour: 0 };
  const damage = run.damage + dealt;
  const total = (run.moves ?? 0) + moves;
  const ended = { ...run, hero: carried, damage, moves: total, loot: [] };
  if (!won) return { ...ended, stage: "lost" };
  if (run.floor === FLOORS) return { ...ended, stage: "won" };

  // XP comes from tiles, mid-fight. Levels earned on the final move
  // (with no fight left to pause) are picked here instead.
  const xp = carried.xp ?? run.xp;
  const level = levelFor(xp);
  const gained = Math.max(0, level - (carried.level ?? run.level));
  const healed = Math.min(carried.maxHp, carried.hp + floorHeal(carried));
  return nextChoice({
    ...run,
    damage,
    moves: total,
    xp,
    level,
    pending: gained,
    relicDue: isBossFloor(run.floor) || isEliteFloor(run.floor),
    hero: {
      ...carried,
      level,
      maxHp: carried.maxHp + gained * LEVEL_HP,
      hp: healed + gained * LEVEL_HP,
    },
  });
}

/** Take one of the offered skills, then the next level-up or the rewards. */
export function chooseSkill(run: RunState, id: SkillId): RunState {
  const offer = run.offers.find((o) => o.id === id);
  if (run.stage !== "level" || !offer) return run;
  return nextChoice({
    ...run,
    pending: run.pending - 1,
    hero: { ...run.hero, skills: { ...run.hero.skills, [id]: offer.rank } },
  });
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

/** Down the stairs to the next floor's fight. */
function descend(run: RunState): RunState {
  return { ...run, floor: run.floor + 1, stage: "fight", loot: [], stock: [] };
}

/** Take one of the offered rewards: then the merchant, or the next floor. */
export function chooseLoot(run: RunState, id: LootId): RunState {
  if (run.stage !== "loot" || !run.loot.some((l) => l.id === id)) return run;
  const next = { ...run, hero: applyLoot(run.hero, id), loot: [] };
  if (!isShopFloor(run.floor)) return descend(next);
  return {
    ...next,
    stage: "shop",
    stock: drawStock(floorSeed(run), run.floor),
  };
}

/** Purchases this hero may make per merchant visit: one, or the Rogue's two. */
export const buysPerVisit = (hero: Hero): number =>
  (hero.cls && CLASSES[hero.cls].buys) || 1;

/** True once this visit's purchases are used up. */
export const shopClosed = (run: RunState): boolean =>
  run.stock.filter((i) => i.sold).length >= buysPerVisit(run.hero);

/**
 * Buy one of the merchant's wares, if it's in stock and affordable. The
 * merchant sells one thing per visit (two to a Rogue); then the rest is
 * closed.
 */
export function buy(run: RunState, id: WareId): RunState {
  const item = run.stock.find((i) => i.id === id);
  if (run.stage !== "shop" || !item || item.sold) return run;
  if (shopClosed(run)) return run;
  if (run.hero.gold < item.price) return run;
  const hero = applyWare({ ...run.hero, gold: run.hero.gold - item.price }, id);
  return {
    ...run,
    hero,
    stock: run.stock.map((i) => (i.id === id ? { ...i, sold: true } : i)),
  };
}

/** Leave the merchant and go down to the next floor. */
export function leaveShop(run: RunState): RunState {
  return run.stage === "shop" ? descend(run) : run;
}

/** Gems a finished run earns: lost runs count the floors cleared. */
export function runGems(run: RunState): number {
  const won = run.stage === "won";
  const cleared = won ? FLOORS : run.floor - 1;
  const bosses = BOSS_FLOORS.filter((f) => f <= cleared).length;
  return gemsFor(cleared, bosses, won);
}
