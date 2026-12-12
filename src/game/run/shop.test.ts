import { describe, expect, it } from "vitest";
import { newHero, type Hero } from "../fight";
import {
  buy,
  chooseLoot,
  drawLoot,
  leaveShop,
  newRun,
  type RunState,
} from "./run";
import { applyWare, drawStock, isShopFloor, priceOf } from "./shop";

/** A run picking its reward after clearing `floor`. */
const picking = (floor: number, hero: Partial<Hero> = {}): RunState => ({
  ...newRun(5),
  floor,
  stage: "loot",
  loot: drawLoot(5, floor),
  hero: { ...newHero(), ...hero },
});

/** A run at the merchant after floor 3 with `gold`. */
const atShop = (gold: number): RunState => {
  const run = picking(3, { gold });
  return chooseLoot(run, run.loot[0]!.id);
};

describe("the merchant", () => {
  it("opens after every third floor", () => {
    expect([1, 2, 3, 4, 6, 9, 10].map(isShopFloor)).toEqual([
      false,
      false,
      true,
      false,
      true,
      true,
      false,
    ]);
    const skip = picking(2);
    expect(chooseLoot(skip, skip.loot[0]!.id)).toMatchObject({
      stage: "fight",
      floor: 3,
    });
    expect(atShop(0)).toMatchObject({ stage: "shop", floor: 3 });
  });

  it("stocks four different wares, priced by depth", () => {
    const stock = drawStock(42, 6);
    expect(stock).toHaveLength(4);
    expect(new Set(stock.map((i) => i.id)).size).toBe(4);
    for (const item of stock) {
      expect(item.price).toBe(priceOf(item.id, 6));
      expect(item.sold).toBe(false);
    }
    expect(drawStock(42, 6)).toEqual(stock);
    expect(priceOf("potion", 12)).toBeGreaterThan(priceOf("potion", 3));
  });

  it("sells a ware once, for its price", () => {
    const run = atShop(500);
    const item = run.stock[0]!;
    const after = buy(run, item.id);
    expect(after.hero.gold).toBe(500 - item.price);
    expect(after.stock[0]!.sold).toBe(true);
    expect(buy(after, item.id)).toBe(after);
  });

  it("refuses a sale you can't afford", () => {
    const run = atShop(1);
    expect(buy(run, run.stock[0]!.id)).toBe(run);
  });

  it("lets you leave for the next floor", () => {
    expect(leaveShop(atShop(0))).toMatchObject({
      stage: "fight",
      floor: 4,
      stock: [],
    });
  });
});

describe("applyWare", () => {
  const hero: Hero = { ...newHero(), hp: 10 };

  it("heals with a potion, up to max health", () => {
    expect(applyWare(hero, "potion").hp).toBe(26);
    expect(applyWare({ ...hero, hp: 39 }, "potion").hp).toBe(40);
  });

  it("raises max health with plating", () => {
    expect(applyWare(hero, "plating")).toMatchObject({ maxHp: 55, hp: 25 });
  });

  it("adds tile power", () => {
    expect(applyWare(hero, "bulwark").bonus).toEqual({ shield: 1 });
  });

  it("fully charges active skills with a tonic", () => {
    const skilled: Hero = {
      ...hero,
      skills: { fireball: 1, smoke: 2, thickskin: 1 },
      charge: { fireball: 3 },
    };
    expect(applyWare(skilled, "tonic").charge).toEqual({
      fireball: 15,
      smoke: 18,
    });
  });
});
