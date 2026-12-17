/**
 * Between runs: gems earned on every run buy permanent upgrades that
 * every later run starts with. Pure and JSON-safe; saving lives in
 * storage.ts.
 */
export type UpgradeId = "vitality" | "purse" | "scholar" | "edge";

export type Upgrade = {
  id: UpgradeId;
  name: string;
  /** What one level gives. */
  text: string;
  /** Gem cost of each level, in order; its length is the max level. */
  costs: readonly number[];
};

export const UPGRADES: Record<UpgradeId, Upgrade> = {
  vitality: {
    id: "vitality",
    name: "Vitality",
    text: "+5 starting max health",
    costs: [10, 20, 30, 40, 50],
  },
  purse: {
    id: "purse",
    name: "Heirloom purse",
    text: "Start every run with +40 gold",
    costs: [15, 30, 45],
  },
  scholar: {
    id: "scholar",
    name: "Scholar",
    text: "+20% XP from every floor",
    costs: [25, 50, 75],
  },
  edge: {
    id: "edge",
    name: "Keen edge",
    text: "Swords +1 power from the start",
    costs: [40, 80],
  },
};

export type Meta = {
  gems: number;
  upgrades: Partial<Record<UpgradeId, number>>;
  /** Damage dealt to monsters across every run (unlocks the Berserker). */
  damage?: number;
};

export const emptyMeta = (): Meta => ({ gems: 0, upgrades: {} });

export const levelOf = (meta: Meta, id: UpgradeId): number =>
  meta.upgrades[id] ?? 0;

/** The gem cost of the next level, or null once maxed. */
export function nextCost(meta: Meta, id: UpgradeId): number | null {
  return UPGRADES[id].costs[levelOf(meta, id)] ?? null;
}

/** Buy the next level of an upgrade, if affordable. */
export function buyUpgrade(meta: Meta, id: UpgradeId): Meta {
  const cost = nextCost(meta, id);
  if (cost === null || meta.gems < cost) return meta;
  return {
    ...meta,
    gems: meta.gems - cost,
    upgrades: { ...meta.upgrades, [id]: levelOf(meta, id) + 1 },
  };
}

/** What a run starts with, given the upgrades bought. */
export type Perks = {
  maxHp: number;
  gold: number;
  /** Multiplies XP earned. */
  xpRate: number;
  swordBonus: number;
};

export function perksOf(meta: Meta): Perks {
  return {
    maxHp: 5 * levelOf(meta, "vitality"),
    gold: 40 * levelOf(meta, "purse"),
    xpRate: 1 + 0.2 * levelOf(meta, "scholar"),
    swordBonus: levelOf(meta, "edge"),
  };
}

export const GEMS_PER_FLOOR = 1;
export const GEMS_PER_BOSS = 5;
export const GEMS_FOR_WIN = 20;

/**
 * Gems for a finished run: one per floor cleared, five per boss beaten,
 * twenty more for clearing all 30 floors.
 */
export function gemsFor(
  floorsCleared: number,
  bossesBeaten: number,
  won: boolean,
): number {
  return (
    floorsCleared * GEMS_PER_FLOOR +
    bossesBeaten * GEMS_PER_BOSS +
    (won ? GEMS_FOR_WIN : 0)
  );
}
