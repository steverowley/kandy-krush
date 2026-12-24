/**
 * Boss and elite abilities. Each one changes how a fight plays:
 * - swarm: attacks bite twice (60% each).
 * - curse: each attack drains 4 charge from every one of your skills.
 * - divide: the first time it drops below half health, it heals a
 *   quarter of its health and attacks a move sooner from then on.
 * - regen: heals 2% of its health after every one of your moves.
 * - ward: the first time it drops below half health, it raises a ward
 *   that soaks the next 20% of its health in damage.
 * - enrage: below 30% health its attacks hit half as hard again.
 */
export type AbilityId =
  | "swarm"
  | "curse"
  | "divide"
  | "regen"
  | "ward"
  | "enrage";

export const ABILITIES: Record<AbilityId, { name: string; text: string }> = {
  swarm: { name: "Swarm", text: "Bites twice" },
  curse: { name: "Curse", text: "Drains your skills' charge" },
  divide: { name: "Divide", text: "Splits and reforms at half health" },
  regen: { name: "Regenerate", text: "Heals after every move" },
  ward: { name: "Bone Ward", text: "Raises a ward at half health" },
  enrage: { name: "Enrage", text: "Hits harder when nearly dead" },
};

/** Elites draw one ability from these. */
export const ELITE_ABILITIES: readonly AbilityId[] = [
  "swarm",
  "curse",
  "regen",
  "enrage",
  "ward",
];

export const SWARM_HIT = 0.6;
export const CURSE_DRAIN = 4;
export const DIVIDE_HEAL = 0.25;
export const REGEN = 0.02;
export const WARD = 0.2;
export const ENRAGE_BELOW = 0.3;
export const ENRAGE = 1.5;

export type MonsterId =
  | "rat"
  | "bat"
  | "slime"
  | "skeleton"
  | "mimic"
  | "wick"
  | "angler"
  | "toad"
  | "hound"
  | "crow";

/** A kind of monster: its stats, before any damage is taken. */
export type MonsterKind = {
  id: MonsterId;
  name: string;
  maxHp: number;
  /** Damage per attack, before armour. */
  damage: number;
  /** Player moves between attacks. */
  every: number;
  /** Bosses guard floors 10, 20 and 30 and wear a crown. */
  boss?: boolean;
  /** Elites guard floors 5, 15 and 25: tougher, with one ability. */
  elite?: boolean;
  /**
   * Health before the deep floors' surge. Skills that hit for a share of
   * a monster's health use this, so they can't shrug the surge off.
   */
  baseHp?: number;
  abilities?: AbilityId[];
};

/**
 * The dungeon's residents. Each asks something different: rats nibble
 * every move, skeletons hit hard but slowly, the toad is a wall.
 */
export const MONSTERS: readonly MonsterKind[] = [
  { id: "rat", name: "Cellar Rat", maxHp: 80, damage: 6, every: 1 },
  { id: "bat", name: "Cave Bat", maxHp: 70, damage: 11, every: 2 },
  { id: "slime", name: "Grave Slime", maxHp: 120, damage: 15, every: 3 },
  { id: "skeleton", name: "Skeleton", maxHp: 100, damage: 20, every: 4 },
  { id: "mimic", name: "Barrel Mimic", maxHp: 110, damage: 16, every: 3 },
  { id: "wick", name: "Candle Acolyte", maxHp: 75, damage: 10, every: 2 },
  { id: "angler", name: "Drowned Angler", maxHp: 90, damage: 21, every: 4 },
  { id: "toad", name: "Crypt Toad", maxHp: 135, damage: 13, every: 3 },
  { id: "hound", name: "Bone Hound", maxHp: 75, damage: 6, every: 1 },
  { id: "crow", name: "Plague Crow", maxHp: 80, damage: 11, every: 2 },
];

/** Who lives where: one list for each ten floors. */
export const RESIDENTS: readonly (readonly MonsterId[])[] = [
  ["rat", "bat", "slime", "skeleton", "mimic", "wick"],
  ["angler", "toad", "slime", "bat", "skeleton"],
  ["hound", "crow", "skeleton", "mimic", "wick"],
];

/** What an elite's ability makes it, for its name: "Swarming Cave Bat". */
export const ELITE_PREFIX: Record<AbilityId, string> = {
  swarm: "Swarming",
  curse: "Cursed",
  divide: "Dividing",
  regen: "Undying",
  ward: "Warded",
  enrage: "Raging",
};
