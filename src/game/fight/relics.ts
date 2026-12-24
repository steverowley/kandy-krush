import type { Suit } from "../engine";

/**
 * Relics: passive treasures won from elites and bosses. Unlike loot,
 * they react to what happens on the board. Their effects clear tiles,
 * which start new cascades, which can set off more relics: that chain
 * reaction is the late game. A cap per move keeps it from running
 * forever.
 */
export type RelicId = "storm" | "ember" | "mirror" | "fang" | "bell" | "echo";

export type Relic = {
  id: RelicId;
  name: string;
  text: string;
  /** The tile it's drawn with. */
  suit: Suit;
};

export const RELICS: Record<RelicId, Relic> = {
  storm: {
    id: "storm",
    name: "Storm Rod",
    text: "Every match of 4 or more calls lightning down on 5 tiles",
    suit: "sword",
  },
  ember: {
    id: "ember",
    name: "Ember Ring",
    text: "Every cascade wave may set 2 tiles ablaze",
    suit: "potion",
  },
  mirror: {
    id: "mirror",
    name: "Mirror Shard",
    text: "Bombs that go off may set off another bomb",
    suit: "shield",
  },
  fang: {
    id: "fang",
    name: "Gilded Fang",
    text: "Coin matches may gild 2 tiles into wilds",
    suit: "coin",
  },
  bell: {
    id: "bell",
    name: "Grave Bell",
    text: "While the monster is below a quarter of its health, every sword on the board strikes after each move",
    suit: "sword",
  },
  echo: {
    id: "echo",
    name: "Echo Stone",
    text: "Chains of 3 or more waves strike again with all their damage",
    suit: "coin",
  },
};

export const RELIC_IDS = Object.keys(RELICS) as RelicId[];

/** Chance each relic fires when its trigger comes up. Overdrive doubles them. */
export const PROC_CHANCE = {
  storm: 1,
  ember: 0.4,
  mirror: 0.6,
  fang: 0.5,
} as const;

export const STORM_TILES = 5;
export const EMBER_TILES = 2;
export const FANG_TILES = 2;
/** Echo Stone: chains this long strike again. */
export const ECHO_WAVES = 3;
/** Relic effects per move; Overdrive raises it. */
export const PROC_CAP = 20;
export const FRENZY_PROC_CAP = 40;
