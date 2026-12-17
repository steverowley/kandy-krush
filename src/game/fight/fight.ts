import {
  newGame,
  trySwap,
  type CascadeStep,
  type Cell,
  type GameState,
  type Suit,
} from "../engine";
import { createRng, pick } from "../engine/rng";
import { CLASS_FOCUS, CLASSES, type ClassId } from "./classes";
import {
  CURSE_DRAIN,
  DIVIDE_HEAL,
  ENRAGE,
  ENRAGE_BELOW,
  MONSTERS,
  REGEN,
  SWARM_HIT,
  WARD,
  type AbilityId,
  type MonsterKind,
} from "./monsters";
import {
  BLOODLUST,
  POISON,
  RAGE,
  RIPOSTE,
  RIPOSTE_HEAL,
  RIPOSTE_KEEP,
  VOLATILE,
  chargeSkills,
  perRank,
  startingArmour,
  type Rank,
  type SkillId,
} from "./skills";

/**
 * A fight: the player's board against one monster. Pure and JSON-safe,
 * like the engine underneath it.
 *
 * Each matched tile is an action (see TILE_POWER). After the player's
 * move resolves, the monster's countdown ticks; at zero it attacks.
 * Armour soaks that hit before health does, then breaks, so shields
 * are timed for the next attack rather than stockpiled.
 */
export type Hero = {
  hp: number;
  maxHp: number;
  /** Soaks the next monster attack, then breaks. */
  armour: number;
  gold: number;
  /** The hero's class in the Descent; none in a quick fight. */
  cls?: ClassId;
  /** Extra power per matched tile, from loot. */
  bonus?: Partial<Record<Suit, number>>;
  /** Skills learned, by rank. */
  skills?: Partial<Record<SkillId, Rank>>;
  /** Active skills' charge, in matched tiles. Carries between floors. */
  charge?: Partial<Record<SkillId, number>>;
  /** Backstab: the next move's swords hit this many times as hard. */
  primed?: number;
};

export type Monster = MonsterKind & {
  hp: number;
  /** Player moves left until the next attack. */
  countdown: number;
  /** Bone Ward: damage still to soak before health is touched. */
  ward?: number;
  /** One-off abilities already used this fight (Divide, Bone Ward). */
  used?: AbilityId[];
};

const has = (m: Monster, id: AbilityId) => m.abilities?.includes(id) ?? false;

/** Damage a monster, a ward soaking it first. Returns how much the ward took. */
export function hurt(monster: Monster, damage: number): number {
  const soaked = Math.min(monster.ward ?? 0, damage);
  if (soaked) monster.ward = (monster.ward ?? 0) - soaked;
  monster.hp = Math.max(0, monster.hp - (damage - soaked));
  return soaked;
}

/**
 * What a monster's abilities do once the hero's damage has landed:
 * Divide and Bone Ward at half health (once each), Regenerate every move.
 * Changes `monster` in place and says what happened.
 */
function afterHit(monster: Monster): string[] {
  const events: string[] = [];
  if (monster.hp === 0) return events;
  const once = (id: AbilityId) => {
    if (!has(monster, id) || monster.used?.includes(id)) return false;
    if (monster.hp > monster.maxHp / 2) return false;
    monster.used = [...(monster.used ?? []), id];
    return true;
  };
  const name = theName(monster);
  if (once("divide")) {
    monster.hp = Math.min(
      monster.maxHp,
      monster.hp + Math.round(monster.maxHp * DIVIDE_HEAL),
    );
    monster.every = Math.max(1, monster.every - 1);
    monster.countdown = Math.min(monster.countdown, monster.every);
    events.push(`${name} splits and reforms, faster than before!`);
  }
  if (once("ward")) {
    monster.ward = Math.round(monster.maxHp * WARD);
    events.push(`${name} raises a ward of bone!`);
  }
  if (has(monster, "regen") && monster.hp < monster.maxHp) {
    monster.hp = Math.min(
      monster.maxHp,
      monster.hp + Math.ceil(monster.maxHp * REGEN),
    );
  }
  return events;
}

/** "The Cave Bat"; bosses' names already start with "The". */
export const theName = (m: MonsterKind) => (m.boss ? m.name : `the ${m.name}`);

/** How hard the monster's next attack hits, before armour. */
export function attackDamage(monster: Monster): number {
  let damage = monster.damage;
  if (has(monster, "enrage") && monster.hp < monster.maxHp * ENRAGE_BELOW)
    damage = Math.round(damage * ENRAGE);
  if (has(monster, "swarm")) damage = 2 * Math.round(damage * SWARM_HIT);
  return damage;
}

export type FightStatus = "fighting" | "won" | "lost";

export type FightState = {
  game: GameState;
  hero: Hero;
  monster: Monster;
  status: FightStatus;
};

/** What a wave (or a whole move) did. */
export type Effects = {
  damage: number;
  armour: number;
  heal: number;
  gold: number;
};

export type MonsterAttack = {
  damage: number;
  /** How much of `damage` the hero's armour soaked. */
  blocked: number;
  /** Riposte: damage struck back at the monster. */
  riposte: number;
  /** Riposte: health the hero got back. */
  mended: number;
  /** Swarm: the attack came as two bites. */
  bites?: number;
  /** Curse: charge drained from each skill. */
  drained?: number;
};

export type TurnResult =
  | { ok: false; reason: "not-adjacent" | "no-match" | "over" }
  | {
      ok: true;
      state: FightState;
      steps: CascadeStep[];
      /** Effects of each cascade wave, in the same order as `steps`. */
      waves: Effects[];
      total: Effects;
      /** Poison: damage the monster took after the move. */
      poison: number;
      /** Damage the monster's ward soaked this move. */
      warded: number;
      /** What the monster's abilities did, in words. */
      events: string[];
      /** Set when the monster struck back after this move. */
      attack?: MonsterAttack;
      reshuffled: boolean;
    };

export const HERO_MAX_HP = 40;

/** Per matched tile: damage, armour, healing or gold. */
export const TILE_POWER: Record<Suit, number> = {
  sword: 2,
  shield: 1,
  potion: 1,
  coin: 1,
};

/** Extra damage for each bomb that goes off. */
export const BOMB_DAMAGE = 4;

const EFFECT_OF: Record<Suit, keyof Effects> = {
  sword: "damage",
  shield: "armour",
  potion: "heal",
  coin: "gold",
};

const none = (): Effects => ({ damage: 0, armour: 0, heal: 0, gold: 0 });

/** Deeper cascade waves hit harder: ×1, ×1.25, ×1.5, ×1.75… */
export function waveFactor(depth: number): number {
  return 1 + 0.25 * (depth - 1);
}

/** Rage: quarters of health missing, 0 to 3. */
export const quartersMissing = (hero: Hero): number =>
  Math.min(3, Math.floor((4 * (hero.maxHp - hero.hp)) / hero.maxHp));

/** How hard this hero's swords hit right now: Rage and Backstab. */
export function swordFactor(hero: Hero): number {
  const rage = 1 + perRank(hero, "rage", RAGE) * quartersMissing(hero);
  return rage * (hero.primed ?? 1);
}

/** What one cascade wave does for `hero` (a plain hero if none given). */
export function effectsOfWave(
  step: CascadeStep,
  hero: Hero = newHero(),
): Effects {
  const fx = none();
  const factor = waveFactor(step.depth);
  const cls = hero.cls ? CLASSES[hero.cls] : null;
  const focus = cls?.suit ?? null;
  const swords = swordFactor(hero);
  for (const group of step.matches) {
    let power = TILE_POWER[group.suit] + (hero.bonus?.[group.suit] ?? 0);
    if (group.suit === focus) power *= CLASS_FOCUS;
    if (group.suit === "sword") power *= swords;
    fx[EFFECT_OF[group.suit]] += Math.round(
      group.cells.length * power * factor,
    );
    // The Rogue's coins strike as well as pay.
    if (group.suit === focus && cls?.strike)
      fx.damage += Math.round(group.cells.length * cls.strike * factor);
  }
  fx.damage +=
    step.bombBlasts * (BOMB_DAMAGE + perRank(hero, "volatile", VOLATILE));
  fx.heal += Math.round(fx.damage * perRank(hero, "bloodlust", BLOODLUST));
  return fx;
}

export function newHero(): Hero {
  return { hp: HERO_MAX_HP, maxHp: HERO_MAX_HP, armour: 0, gold: 0 };
}

/**
 * A fresh fight. `hero` carries health, gold, bonuses and skills over
 * from an earlier floor; armour never carries over (class and Thick Skin
 * set what each fight starts with).
 */
export function newFight(
  seed: number,
  kind?: MonsterKind,
  hero: Hero = newHero(),
): FightState {
  const chosen = kind ?? pick(createRng(seed ^ 0x5bd1e995), MONSTERS);
  return {
    game: newGame(seed),
    hero: { ...hero, armour: startingArmour(hero) },
    monster: { ...chosen, hp: chosen.maxHp, countdown: chosen.every },
    status: "fighting",
  };
}

/** The player's swap, its effects, then the monster's reply. Pure. */
export function playTurn(state: FightState, a: Cell, b: Cell): TurnResult {
  if (state.status !== "fighting") return { ok: false, reason: "over" };
  const move = trySwap(state.game, a, b);
  if (!move.ok) return move;

  const waves = move.steps.map((step) => effectsOfWave(step, state.hero));
  const total = waves.reduce(
    (sum, w) => ({
      damage: sum.damage + w.damage,
      armour: sum.armour + w.armour,
      heal: sum.heal + w.heal,
      gold: sum.gold + w.gold,
    }),
    none(),
  );

  const tiles: Partial<Record<Suit, number>> = {};
  for (const step of move.steps)
    for (const group of step.matches)
      tiles[group.suit] = (tiles[group.suit] ?? 0) + group.cells.length;

  const hero: Hero = {
    ...chargeSkills(state.hero, tiles),
    hp: Math.min(state.hero.maxHp, state.hero.hp + total.heal),
    armour: state.hero.armour + total.armour,
    gold: state.hero.gold + total.gold,
  };
  // A Backstab is spent on the move after it, swords or not.
  delete hero.primed;
  const monster: Monster = { ...state.monster };
  let warded = hurt(monster, total.damage);

  // Poison works between the hero's move and the monster's reply.
  const poison =
    monster.hp > 0
      ? Math.min(
          monster.hp,
          Math.round(monster.maxHp * perRank(hero, "poison", POISON)),
        )
      : 0;
  warded += hurt(monster, poison);
  const events = afterHit(monster);

  let status: FightStatus = "fighting";
  let attack: MonsterAttack | undefined;
  if (monster.hp === 0) status = "won";
  else if (--monster.countdown === 0) {
    const damage = attackDamage(monster);
    const blocked = Math.min(hero.armour, damage);
    // Armour lasts until it's struck: whatever the hit didn't use breaks,
    // apart from the share Riposte keeps.
    hero.armour = Math.floor(
      (hero.armour - blocked) * perRank(hero, "riposte", RIPOSTE_KEEP),
    );
    hero.hp = Math.max(0, hero.hp - (damage - blocked));
    monster.countdown = monster.every;
    // Curse: the attack drains every skill's charge.
    let drained: number | undefined;
    if (has(monster, "curse") && hero.charge) {
      drained = CURSE_DRAIN;
      hero.charge = Object.fromEntries(
        Object.entries(hero.charge).map(([id, c]) => [
          id,
          Math.max(0, (c ?? 0) - CURSE_DRAIN),
        ]),
      );
    }
    // A riposte only lands if the hero is still standing.
    const riposte =
      hero.hp > 0
        ? Math.min(
            monster.hp,
            Math.round(blocked * perRank(hero, "riposte", RIPOSTE)),
          )
        : 0;
    warded += hurt(monster, riposte);
    const mended =
      hero.hp > 0
        ? Math.min(
            hero.maxHp - hero.hp,
            Math.round(blocked * perRank(hero, "riposte", RIPOSTE_HEAL)),
          )
        : 0;
    hero.hp += mended;
    attack = { damage, blocked, riposte, mended };
    if (has(monster, "swarm")) attack.bites = 2;
    if (drained) attack.drained = drained;
    if (hero.hp === 0) status = "lost";
    else if (monster.hp === 0) status = "won";
  }

  return {
    ok: true,
    state: { game: move.state, hero, monster, status },
    steps: move.steps,
    waves,
    total,
    poison,
    warded,
    events,
    attack,
    reshuffled: move.reshuffled,
  };
}
