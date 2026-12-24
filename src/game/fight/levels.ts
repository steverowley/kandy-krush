import { createRng, nextInt } from "../engine/rng";
import type { FightState, Hero } from "./fight";
import { SKILLS, canLearn, rankOf, type Rank, type SkillId } from "./skills";

/**
 * Levelling, Vampire Survivors style: every tile the hero matches (or a
 * relic strikes) is XP, so levels come mid-fight. Each level pauses the
 * fight for a pick of three skills or class upgrades and adds max health.
 */
export const XP_PER_TILE = 1;

/** Max health gained on each level-up. */
export const LEVEL_HP = 4;

/** Total XP needed to reach `level`: 25 for level 2, rising by 16 a level. */
export function xpForLevel(level: number): number {
  const n = level - 1;
  return 25 * n + 8 * n * (n - 1);
}

export function levelFor(xp: number): number {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  return level;
}

/** How far through the current level the hero is, 0 to 1. */
export function levelProgress(xp: number): number {
  const level = levelFor(xp);
  const from = xpForLevel(level);
  return (xp - from) / (xpForLevel(level + 1) - from);
}

/** A level-up choice: learn a skill (rank 1) or raise it to `rank`. */
export type SkillOffer = { id: SkillId; rank: Rank };

/** Up to three skills this hero could learn or raise, chosen by `seed`. */
export function pickOffers(seed: number, hero: Hero): SkillOffer[] {
  const rng = createRng(seed);
  const pool: SkillOffer[] = Object.values(SKILLS)
    .filter((s) => canLearn(hero, s) && rankOf(hero, s.id) < 3)
    .map((s) => ({ id: s.id, rank: (rankOf(hero, s.id) + 1) as Rank }));
  const out: SkillOffer[] = [];
  while (out.length < 3 && pool.length > 0)
    out.push(pool.splice(nextInt(rng, pool.length), 1)[0]!);
  return out;
}

/** Levels earned in this fight and not yet spent on a skill. */
export const unspent = (hero: Hero): number =>
  Math.max(0, levelFor(hero.xp ?? 0) - (hero.level ?? 1));

/** The pick of three for the hero's next level-up in this fight. */
export function fightOffers(state: FightState): SkillOffer[] {
  const level = (state.hero.level ?? 1) + 1;
  const seed =
    (Math.imul(state.game.moves + 1, 0x9e3779b1) ^
      Math.imul(level, 0x85ebca6b)) >>>
    0;
  return pickOffers(seed, state.hero);
}

/**
 * Spend one level: learn (or raise) one of the offered skills and gain
 * max health. With every skill maxed, `id` is null and only the health
 * is gained. Pure; returns the state unchanged if there's no level to
 * spend or the skill wasn't offered.
 */
export function levelUp(state: FightState, id: SkillId | null): FightState {
  const { hero } = state;
  if (unspent(hero) === 0) return state;
  const offers = fightOffers(state);
  const offer = offers.find((o) => o.id === id);
  if (offers.length > 0 && !offer) return state;
  return {
    ...state,
    hero: {
      ...hero,
      level: (hero.level ?? 1) + 1,
      maxHp: hero.maxHp + LEVEL_HP,
      hp: hero.hp + LEVEL_HP,
      ...(offer ? { skills: { ...hero.skills, [offer.id]: offer.rank } } : {}),
    },
  };
}
