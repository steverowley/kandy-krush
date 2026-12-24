import type { Suit } from "../engine";
import type { SkillId } from "./skills";

/**
 * Classes: who the hero is for a whole run. Each sets starting health
 * and armour, a tile type it is good with (+50% power), one skill it
 * starts with, and a few skills only it can learn on level-ups.
 *
 * One class is open from the start; the rest are unlocked by playing.
 * The Cleric arrives with the Daily Dungeon (phase 6), which unlocks it.
 */
export type ClassId = "knight" | "rogue" | "alchemist" | "berserker";

/** What unlocks a class, measured across every run on this device. */
export type Progress = {
  /** Deepest floor reached. */
  best: number;
  /** Damage dealt to monsters, all runs added up. */
  damage: number;
};

export type Unlock =
  | { kind: "open" }
  | { kind: "floor"; floor: number; text: string }
  | { kind: "damage"; damage: number; text: string };

export type HeroClass = {
  id: ClassId;
  name: string;
  /** One line on how it plays. */
  blurb: string;
  /** The tile type it gets +50% from. */
  suit: Suit;
  maxHp: number;
  /** Armour at the start of every fight. */
  armour: number;
  /** Damage each matched tile of the class's own type also deals. */
  strike?: number;
  /** Bulwark: extra strike per tile for each point of armour carried. */
  strikeArmour?: number;
  /** How much more armour he can gain and carry than the others. */
  guard?: number;
  /** Purchases per merchant visit (everyone else gets one). */
  buys?: number;
  /** The skill it starts every run with, at rank I. */
  skill: SkillId;
  unlock: Unlock;
};

/** Power bonus on the class's own tile type. */
export const CLASS_FOCUS = 1.5;

export const CLASSES: Record<ClassId, HeroClass> = {
  knight: {
    id: "knight",
    name: "Knight",
    blurb:
      "Bulwark: every shield he matches strikes, harder the more armour he carries.",
    suit: "shield",
    maxHp: 44,
    armour: 5,
    strike: 1,
    strikeArmour: 0.6,
    guard: 1.5,
    skill: "bash",
    unlock: { kind: "open" },
  },
  rogue: {
    id: "rogue",
    name: "Rogue",
    blurb:
      "Coins strike as well as pay, and the merchant sells him two things.",
    suit: "coin",
    maxHp: 38,
    armour: 0,
    strike: 1,
    buys: 2,
    skill: "backstab",
    unlock: { kind: "floor", floor: 5, text: "Reach floor 5" },
  },
  alchemist: {
    id: "alchemist",
    name: "Alchemist",
    blurb: "Brews bombs and drops them exactly where they're needed.",
    suit: "potion",
    maxHp: 38,
    armour: 0,
    skill: "firebomb",
    unlock: { kind: "floor", floor: 11, text: "Beat the first boss" },
  },
  berserker: {
    id: "berserker",
    name: "Berserker",
    blurb: "Less health, heavier swords. Hits hardest when nearly dead.",
    suit: "sword",
    maxHp: 28,
    armour: 0,
    skill: "rage",
    unlock: {
      kind: "damage",
      damage: 10000,
      text: "Deal 10,000 damage in total",
    },
  },
};

export const CLASS_IDS = Object.keys(CLASSES) as ClassId[];

export function isUnlocked(id: ClassId, progress: Progress): boolean {
  const { unlock } = CLASSES[id];
  switch (unlock.kind) {
    case "open":
      return true;
    case "floor":
      return progress.best >= unlock.floor;
    case "damage":
      return progress.damage >= unlock.damage;
  }
}

/** How close the player is to unlocking a class, e.g. "Best so far: floor 3". */
export function unlockProgress(id: ClassId, progress: Progress): string {
  const { unlock } = CLASSES[id];
  switch (unlock.kind) {
    case "open":
      return "";
    case "floor":
      return progress.best > 0
        ? `Deepest so far: floor ${progress.best}`
        : "No runs yet";
    case "damage":
      return `${Math.min(progress.damage, unlock.damage).toLocaleString("en-GB")} / ${unlock.damage.toLocaleString("en-GB")} dealt`;
  }
}

/** Classes that `after` unlocks and `before` didn't. */
export function newlyUnlocked(before: Progress, after: Progress): ClassId[] {
  return CLASS_IDS.filter(
    (id) => !isUnlocked(id, before) && isUnlocked(id, after),
  );
}
