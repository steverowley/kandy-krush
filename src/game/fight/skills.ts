import { plantBomb, type Cell, type Suit } from "../engine";
import { CLASSES, type ClassId } from "./classes";
import { hurt, shareBase, type FightState, type Hero } from "./fight";

/**
 * Skills, learned and upgraded on level-ups (ranks I–III).
 *
 * Active skills charge from matched tiles of one type and are tapped to
 * fire; firing doesn't use a move. Passive skills are always on.
 * Skills with a `cls` belong to that class: it starts with one of them
 * and only it is offered the rest. The others are shared.
 */
export type SkillId =
  | "fireball"
  | "bash"
  | "mend"
  | "smoke"
  | "thickskin"
  | "secondwind"
  | "riposte"
  | "backstab"
  | "poison"
  | "firebomb"
  | "volatile"
  | "rage"
  | "bloodlust";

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
  /** Only this class can learn it. */
  cls?: ClassId;
  /** Fired at a tile the player taps. */
  target?: boolean;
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
  mend: {
    id: "mend",
    name: "Mend",
    kind: "active",
    suit: "potion",
    cost: 24,
    ranks: [
      "Heal 15% of your max health",
      "Heal 22% of your max health",
      "Heal 30% of your max health",
    ],
  },
  smoke: {
    id: "smoke",
    name: "Smoke Bomb",
    kind: "active",
    suit: "coin",
    cost: 18,
    ranks: [
      "Delay the next attack by 1 move, once per attack",
      "Delay the next attack by 2 moves, once per attack",
      "Delay the next attack by 3 moves, once per attack",
    ],
  },
  thickskin: {
    id: "thickskin",
    name: "Thick Skin",
    kind: "passive",
    suit: "shield",
    cost: 0,
    ranks: [
      "Start every fight with 4 more armour",
      "Start every fight with 8 more armour",
      "Start every fight with 12 more armour",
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

  // Knight
  bash: {
    id: "bash",
    name: "Shield Bash",
    kind: "active",
    suit: "shield",
    cost: 8,
    cls: "knight",
    ranks: [
      "Spend all your armour to hit for 3× it + 6% of the monster's max health",
      "Spend all your armour to hit for 4× it + 9% of the monster's max health",
      "Spend all your armour to hit for 5× it + 12% of the monster's max health",
    ],
  },
  riposte: {
    id: "riposte",
    name: "Riposte",
    kind: "passive",
    suit: "shield",
    cost: 0,
    cls: "knight",
    ranks: [
      "When armour blocks a hit: strike back for what it blocked, heal a quarter of it, keep 25% of the armour left",
      "When armour blocks a hit: strike back for 1.5× what it blocked, heal half of it, keep half the armour left",
      "When armour blocks a hit: strike back for 2× what it blocked, heal 75% of it, keep 75% of the armour left",
    ],
  },

  // Rogue
  backstab: {
    id: "backstab",
    name: "Backstab",
    kind: "active",
    suit: "coin",
    cost: 15,
    cls: "rogue",
    ranks: [
      "Your next move's swords hit 2× as hard",
      "Your next move's swords hit 2.5× as hard",
      "Your next move's swords hit 3× as hard",
    ],
  },
  poison: {
    id: "poison",
    name: "Poison",
    kind: "passive",
    suit: "sword",
    cost: 0,
    cls: "rogue",
    ranks: [
      "The monster loses 1% of its max health after each of your moves",
      "The monster loses 1.5% of its max health after each of your moves",
      "The monster loses 2% of its max health after each of your moves",
    ],
  },

  // Alchemist
  firebomb: {
    id: "firebomb",
    name: "Firebomb",
    kind: "active",
    suit: "potion",
    cost: 14,
    cls: "alchemist",
    target: true,
    ranks: [
      "Turn a tile into a bomb and burn 4% of the monster's max health",
      "Turn a tile into a bomb and burn 8% of the monster's max health",
      "Turn a tile into a bomb and burn 12% of the monster's max health",
    ],
  },
  volatile: {
    id: "volatile",
    name: "Volatile Mix",
    kind: "passive",
    suit: "potion",
    cost: 0,
    cls: "alchemist",
    ranks: [
      "Every bomb that goes off deals 4 more damage",
      "Every bomb that goes off deals 8 more damage",
      "Every bomb that goes off deals 12 more damage",
    ],
  },

  // Berserker
  rage: {
    id: "rage",
    name: "Rage",
    kind: "passive",
    suit: "sword",
    cost: 0,
    cls: "berserker",
    ranks: [
      "Swords hit 10% harder for each quarter of health you're missing",
      "Swords hit 20% harder for each quarter of health you're missing",
      "Swords hit 30% harder for each quarter of health you're missing",
    ],
  },
  bloodlust: {
    id: "bloodlust",
    name: "Bloodlust",
    kind: "passive",
    suit: "sword",
    cost: 0,
    cls: "berserker",
    ranks: [
      "Heal 8% of the damage you deal",
      "Heal 12% of the damage you deal",
      "Heal 16% of the damage you deal",
    ],
  },
};

const FIREBALL = [0.15, 0.22, 0.3] as const;
const BASH = [3, 4, 5] as const;
const BASH_SHARE = [0.06, 0.09, 0.12] as const;
const MEND = [0.15, 0.22, 0.3] as const;
const SMOKE = [1, 2, 3] as const;
const THICK_SKIN = [4, 8, 12] as const;
const SECOND_WIND = [4, 7, 10] as const;
export const RIPOSTE = [1, 1.5, 2] as const;
/** Riposte also keeps this share of the armour a hit didn't use. */
export const RIPOSTE_KEEP = [0.25, 0.5, 0.75] as const;
/** …and heals this share of what the armour blocked. */
export const RIPOSTE_HEAL = [0.25, 0.5, 0.75] as const;
export const BACKSTAB = [2, 2.5, 3] as const;
export const POISON = [0.01, 0.015, 0.02] as const;
const FIREBOMB = [0.04, 0.08, 0.12] as const;
export const VOLATILE = [4, 8, 12] as const;
export const RAGE = [0.1, 0.2, 0.3] as const;
export const BLOODLUST = [0.08, 0.12, 0.16] as const;

export const rankOf = (hero: Hero, id: SkillId): Rank | 0 =>
  hero.skills?.[id] ?? 0;

/** The value for a skill's rank from a per-rank table, or 0 if unlearned. */
export function perRank(
  hero: Hero,
  id: SkillId,
  table: readonly [number, number, number],
): number {
  const rank = rankOf(hero, id);
  return rank ? table[rank - 1] : 0;
}

/** Skills this hero may be offered: the shared ones and its class's own. */
export const canLearn = (hero: Hero, skill: Skill): boolean =>
  !skill.cls || skill.cls === hero.cls;

/** The hero's active skills, in a fixed order. */
export const activeSkills = (hero: Hero): Skill[] =>
  Object.values(SKILLS).filter(
    (s) => s.kind === "active" && rankOf(hero, s.id) > 0,
  );

/** Armour a hero starts each fight with: class plus Thick Skin. */
export function startingArmour(hero: Hero): number {
  const base = hero.cls ? CLASSES[hero.cls].armour : 0;
  return base + perRank(hero, "thickskin", THICK_SKIN);
}

/** Healing after a floor is won. */
export function floorHeal(hero: Hero): number {
  return perRank(hero, "secondwind", SECOND_WIND);
}

/**
 * Add a move's matched tiles to the charge of the hero's active skills.
 * One move can only half-fill a skill, or late chains would fire every
 * skill on every move.
 */
export function chargeSkills(
  hero: Hero,
  tiles: Partial<Record<Suit, number>>,
): Hero {
  const actives = activeSkills(hero);
  if (actives.length === 0) return hero;
  const charge = { ...hero.charge };
  for (const s of actives) {
    charge[s.id] = Math.min(
      s.cost,
      (charge[s.id] ?? 0) + Math.min(Math.ceil(s.cost / 2), tiles[s.suit] ?? 0),
    );
  }
  return { ...hero, charge };
}

/** Charged and usable. Smoke Bomb only works once on each attack. */
export const isReady = (hero: Hero, id: SkillId): boolean =>
  !(id === "smoke" && hero.smoked) &&
  rankOf(hero, id) > 0 &&
  SKILLS[id].kind === "active" &&
  (hero.charge?.[id] ?? 0) >= SKILLS[id].cost;

export type SkillResult =
  | { ok: false; reason: "not-ready" | "over" | "needs-target" }
  | {
      ok: true;
      state: FightState;
      damage: number;
      heal: number;
      /** Moves added to the monster's countdown. */
      delay: number;
      /** Backstab: how hard the next move's swords hit. */
      primed?: number;
      /** Firebomb: where the bomb was planted. */
      planted?: Cell;
    };

/**
 * Fire a charged active skill. Doesn't use a move. Pure.
 * Skills with `target` need the tile the player tapped.
 */
export function fireSkill(
  state: FightState,
  id: SkillId,
  target?: Cell,
): SkillResult {
  if (state.status !== "fighting") return { ok: false, reason: "over" };
  if (!isReady(state.hero, id)) return { ok: false, reason: "not-ready" };
  if (SKILLS[id].target && !target)
    return { ok: false, reason: "needs-target" };
  const rank = rankOf(state.hero, id) as Rank;
  const i = rank - 1;

  let hero: Hero = { ...state.hero, charge: { ...state.hero.charge, [id]: 0 } };
  let monster = state.monster;
  let game = state.game;
  let damage = 0;
  let heal = 0;
  let delay = 0;
  let primed: number | undefined;
  let planted: Cell | undefined;

  switch (id) {
    case "fireball":
      damage = Math.round(shareBase(monster) * FIREBALL[i]);
      break;
    case "bash":
      damage =
        hero.armour * BASH[i] + Math.round(shareBase(monster) * BASH_SHARE[i]);
      // The armour goes into the blow: Bash cashes in your defence.
      hero = { ...hero, armour: 0 };
      break;
    case "mend":
      heal = Math.min(hero.maxHp - hero.hp, Math.round(hero.maxHp * MEND[i]));
      hero = { ...hero, hp: hero.hp + heal };
      break;
    case "smoke":
      delay = SMOKE[i];
      monster = { ...monster, countdown: monster.countdown + delay };
      hero = { ...hero, smoked: true };
      break;
    case "backstab":
      primed = BACKSTAB[i];
      hero = { ...hero, primed };
      break;
    case "firebomb": {
      const next = plantBomb(game, target!);
      if (!next) return { ok: false, reason: "needs-target" };
      game = next;
      planted = target;
      damage = Math.round(shareBase(monster) * FIREBOMB[i]);
      break;
    }
    default:
      return { ok: false, reason: "not-ready" };
  }

  monster = { ...monster };
  hurt(monster, damage);
  return {
    ok: true,
    state: {
      ...state,
      game,
      hero,
      monster,
      status: monster.hp === 0 ? "won" : "fighting",
    },
    damage,
    heal,
    delay,
    primed,
    planted,
  };
}
