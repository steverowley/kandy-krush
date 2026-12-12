import { createRng, nextInt } from "../engine/rng";
import type { Suit } from "../engine";
import { activeSkills, type Hero } from "../fight";

/**
 * The merchant: every third floor, four wares for the gold coins have
 * earned. Prices rise with depth. Pure and JSON-safe.
 */
export const SHOP_EVERY = 3;

export type WareId =
  | "potion"
  | "plating"
  | "whetstone"
  | "bulwark"
  | "herbs"
  | "tonic";

export type Ware = {
  id: WareId;
  name: string;
  text: string;
  /** The tile it's drawn with. */
  suit: Suit;
};

export type StockItem = { id: WareId; price: number; sold: boolean };

export const WARES: Record<WareId, Ware> = {
  potion: {
    id: "potion",
    name: "Health potion",
    text: "Heal 40% of your health",
    suit: "potion",
  },
  plating: {
    id: "plating",
    name: "Iron plating",
    text: "+15 max health, heal 15",
    suit: "shield",
  },
  whetstone: {
    id: "whetstone",
    name: "Whetstone",
    text: "Swords +1 power",
    suit: "sword",
  },
  bulwark: {
    id: "bulwark",
    name: "Bulwark",
    text: "Shields +1 power",
    suit: "shield",
  },
  herbs: {
    id: "herbs",
    name: "Herb pouch",
    text: "Potions +1 power",
    suit: "potion",
  },
  tonic: {
    id: "tonic",
    name: "Skill tonic",
    text: "Fully charge your active skills",
    suit: "coin",
  },
};

/** Base price, and how much it rises per floor. */
const PRICE: Record<WareId, [base: number, perFloor: number]> = {
  potion: [30, 3],
  plating: [60, 5],
  whetstone: [80, 6],
  bulwark: [80, 6],
  herbs: [80, 6],
  tonic: [25, 2],
};

export const priceOf = (id: WareId, floor: number): number =>
  PRICE[id][0] + PRICE[id][1] * floor;

export const isShopFloor = (floor: number): boolean => floor % SHOP_EVERY === 0;

/** Four different wares, fixed by `seed` (the run's seed for this floor). */
export function drawStock(seed: number, floor: number): StockItem[] {
  const rng = createRng(seed ^ 0x27d4eb2f);
  const pool = Object.keys(WARES) as WareId[];
  const out: StockItem[] = [];
  while (out.length < 4) {
    const id = pool.splice(nextInt(rng, pool.length), 1)[0]!;
    out.push({ id, price: priceOf(id, floor), sold: false });
  }
  return out;
}

/** One more power for every matched tile of `suit`. */
export function addBonus(hero: Hero, suit: Suit): Hero {
  const bonus = { ...hero.bonus };
  bonus[suit] = (bonus[suit] ?? 0) + 1;
  return { ...hero, bonus };
}

export function applyWare(hero: Hero, id: WareId): Hero {
  switch (id) {
    case "potion":
      return {
        ...hero,
        hp: Math.min(hero.maxHp, hero.hp + Math.round(hero.maxHp * 0.4)),
      };
    case "plating":
      return { ...hero, maxHp: hero.maxHp + 15, hp: hero.hp + 15 };
    case "whetstone":
      return addBonus(hero, "sword");
    case "bulwark":
      return addBonus(hero, "shield");
    case "herbs":
      return addBonus(hero, "potion");
    case "tonic": {
      const charge = { ...hero.charge };
      for (const s of activeSkills(hero)) charge[s.id] = s.cost;
      return { ...hero, charge };
    }
  }
}
