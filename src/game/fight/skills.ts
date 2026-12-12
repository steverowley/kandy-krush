import type { Suit } from "../engine";
import type { FightState, Hero } from "./fight";

/**
 * Skills, learned and upgraded on level-ups (ranks I–III).
 *
 * Active skills charge from matched tiles of one type and are tapped to
 * fire; firing doesn't use a move. Passive skills are always on.
 * This is the shared pool; classes (phase 5) will add their own.
 */
export type SkillId =
  | "fireball"
  | "bash"
  | "mend"
  | "smoke"
  | "thickskin"
  | "secondwind";

export type Rank = 1 | 2 | 3;

export type Skill = {
  id: SkillId;
  name: string;
  kind: "active" | "passive";
  /** Actives: the tile that charges it. Passives: the tile it's drawn with. */
  suit: Suit;
  /** Actives: matched tiles needed to fire. */
  cost: number;
  /** What each rank does, for the level-up cards. */
  ranks: readonly [string, string, string];
};

export const SKILLS: Record<SkillId, Skill> = {
  fireball: {
    id: "fireball",
    name: "Fireball",
    kind: "active",
    suit: "sword",
    cost: 15,
    ranks: [
      "Burn 15% of the monster's max health",
      "Burn 22% of the monster's max health",
      "Burn 30% of the monster's max health",
    ],
  },
  bash: {
    id: "bash",
    name: "Shield Bash",
    kind: "active",
    suit: "shield",
    cost: 8,
    ranks: [
      "Spend your armour as 3× damage",
      "Spend your armour as 4× damage",
      "Spend your armour as 5× damage",
    ],
  },
  mend: {
    id: "mend",
    name: "Mend",
    kind: "active",
    suit: "potion",
    cost: 18,
    ranks: [
      "Heal 20% of your max health",
      "Heal 30% of your max health",
      "Heal 40% of your max health",
    ],
  },
  smoke: {
    id: "smoke",
    name: "Smoke Bomb",
    kind: "active",
    suit: "coin",
    cost: 18,
    ranks: [
      "Delay the next attack by 1 move",
      "Delay the next attack by 2 moves",
      "Delay the next attack by 3 moves",
    ],
  },
  thickskin: {
    id: "thickskin",
    name: "Thick Skin",
    kind: "passive",
    suit: "shield",
    cost: 0,
    ranks: [
      "Start every fight with 4 armour",
      "Start every fight with 8 armour",
      "Start every fight with 12 armour",
    ],
  },
  secondwind: {
    id: "secondwind",
    name: "Second Wind",
    kind: "passive",
    suit: "potion",
    cost: 0,
    ranks: [
      "Heal 4 after every floor",
      "Heal 7 after every floor",
      "Heal 10 after every floor",
    ],
  },
};

const FIREBALL = [0.15, 0.22, 0.3] as const;
const BASH = [3, 4, 5] as const;
const MEND = [0.2, 0.3, 0.4] as const;
const SMOKE = [1, 2, 3] as const;
const THICK_SKIN = [4, 8, 12] as const;
const SECOND_WIND = [4, 7, 10] as const;

export const rankOf = (hero: Hero, id: SkillId): Rank | 0 =>
  hero.skills?.[id] ?? 0;

/** The hero's active skills, in a fixed order. */
export const activeSkills = (hero: Hero): Skill[] =>
  Object.values(SKILLS).filter(
    (s) => s.kind === "active" && rankOf(hero, s.id) > 0,
  );

/** Armour a hero starts each fight with. */
export function startingArmour(hero: Hero): number {
  const rank = rankOf(hero, "thickskin");
  return rank ? THICK_SKIN[rank - 1] : 0;
}

/** Healing after a floor is won. */
export function floorHeal(hero: Hero): number {
  const rank = rankOf(hero, "secondwind");
  return rank ? SECOND_WIND[rank - 1] : 0;
}

/** Add a move's matched tiles to the charge of the hero's active skills. */
export function chargeSkills(
  hero: Hero,
  tiles: Partial<Record<Suit, number>>,
): Hero {
  const actives = activeSkills(hero);
  if (actives.length === 0) return hero;
  const charge = { ...hero.charge };
  for (const s of actives) {
    charge[s.id] = Math.min(s.cost, (charge[s.id] ?? 0) + (tiles[s.suit] ?? 0));
  }
  return { ...hero, charge };
}

export const isReady = (hero: Hero, id: SkillId): boolean =>
  rankOf(hero, id) > 0 &&
  SKILLS[id].kind === "active" &&
  (hero.charge?.[id] ?? 0) >= SKILLS[id].cost;

export type SkillResult =
  | { ok: false; reason: "not-ready" | "over" }
  | {
      ok: true;
      state: FightState;
      damage: number;
      heal: number;
      /** Moves added to the monster's countdown. */
      delay: number;
    };

/** Fire a charged active skill. Doesn't use a move. Pure. */
export function fireSkill(state: FightState, id: SkillId): SkillResult {
  if (state.status !== "fighting") return { ok: false, reason: "over" };
  if (!isReady(state.hero, id)) return { ok: false, reason: "not-ready" };
  const rank = rankOf(state.hero, id) as Rank;
  const i = rank - 1;

  let hero: Hero = { ...state.hero, charge: { ...state.hero.charge, [id]: 0 } };
  let monster = state.monster;
  let damage = 0;
  let heal = 0;
  let delay = 0;

  switch (id) {
    case "fireball":
      damage = Math.round(monster.maxHp * FIREBALL[i]);
      break;
    case "bash":
      damage = hero.armour * BASH[i];
      hero = { ...hero, armour: 0 };
      break;
    case "mend":
      heal = Math.min(hero.maxHp - hero.hp, Math.round(hero.maxHp * MEND[i]));
      hero = { ...hero, hp: hero.hp + heal };
      break;
    case "smoke":
      delay = SMOKE[i];
      monster = { ...monster, countdown: monster.countdown + delay };
      break;
    default:
      return { ok: false, reason: "not-ready" };
  }

  monster = { ...monster, hp: Math.max(0, monster.hp - damage) };
  return {
    ok: true,
    state: {
      ...state,
      hero,
      monster,
      status: monster.hp === 0 ? "won" : "fighting",
    },
    damage,
    heal,
    delay,
  };
}
