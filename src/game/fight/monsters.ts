/** A kind of monster: its stats, before any damage is taken. */
export type MonsterKind = {
  id: "rat" | "bat" | "slime" | "skeleton";
  name: string;
  maxHp: number;
  /** Damage per attack, before armour. */
  damage: number;
  /** Player moves between attacks. */
  every: number;
  /** Bosses guard floors 10, 20 and 30 and wear a crown. */
  boss?: boolean;
};

/**
 * The first floors' monsters. Each asks something different: rats nibble
 * every move, skeletons hit hard but slowly.
 */
export const MONSTERS: readonly MonsterKind[] = [
  { id: "rat", name: "Cellar Rat", maxHp: 80, damage: 6, every: 1 },
  { id: "bat", name: "Cave Bat", maxHp: 70, damage: 11, every: 2 },
  { id: "slime", name: "Grave Slime", maxHp: 120, damage: 15, every: 3 },
  { id: "skeleton", name: "Skeleton", maxHp: 100, damage: 20, every: 4 },
];
