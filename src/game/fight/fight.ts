import {
  newGame,
  trySwap,
  type CascadeStep,
  type Cell,
  type GameState,
  type Suit,
} from "../engine";
import { createRng, pick } from "../engine/rng";
import { MONSTERS, type MonsterKind } from "./monsters";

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
};

export type Monster = MonsterKind & {
  hp: number;
  /** Player moves left until the next attack. */
  countdown: number;
};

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

export function effectsOfWave(step: CascadeStep): Effects {
  const fx = none();
  const factor = waveFactor(step.depth);
  for (const group of step.matches) {
    fx[EFFECT_OF[group.suit]] += Math.round(
      group.cells.length * TILE_POWER[group.suit] * factor,
    );
  }
  fx.damage += step.bombBlasts * BOMB_DAMAGE;
  return fx;
}

export function newFight(seed: number, kind?: MonsterKind): FightState {
  const chosen = kind ?? pick(createRng(seed ^ 0x5bd1e995), MONSTERS);
  return {
    game: newGame(seed),
    hero: { hp: HERO_MAX_HP, maxHp: HERO_MAX_HP, armour: 0, gold: 0 },
    monster: { ...chosen, hp: chosen.maxHp, countdown: chosen.every },
    status: "fighting",
  };
}

/** The player's swap, its effects, then the monster's reply. Pure. */
export function playTurn(state: FightState, a: Cell, b: Cell): TurnResult {
  if (state.status !== "fighting") return { ok: false, reason: "over" };
  const move = trySwap(state.game, a, b);
  if (!move.ok) return move;

  const waves = move.steps.map(effectsOfWave);
  const total = waves.reduce(
    (sum, w) => ({
      damage: sum.damage + w.damage,
      armour: sum.armour + w.armour,
      heal: sum.heal + w.heal,
      gold: sum.gold + w.gold,
    }),
    none(),
  );

  const hero: Hero = {
    ...state.hero,
    hp: Math.min(state.hero.maxHp, state.hero.hp + total.heal),
    armour: state.hero.armour + total.armour,
    gold: state.hero.gold + total.gold,
  };
  const monster: Monster = {
    ...state.monster,
    hp: Math.max(0, state.monster.hp - total.damage),
  };

  let status: FightStatus = "fighting";
  let attack: MonsterAttack | undefined;
  if (monster.hp === 0) status = "won";
  else if (--monster.countdown === 0) {
    const blocked = Math.min(hero.armour, monster.damage);
    attack = { damage: monster.damage, blocked };
    // Armour lasts until it's struck: whatever the hit didn't use breaks.
    hero.armour = 0;
    hero.hp = Math.max(0, hero.hp - (monster.damage - blocked));
    monster.countdown = monster.every;
    if (hero.hp === 0) status = "lost";
  }

  return {
    ok: true,
    state: { game: move.state, hero, monster, status },
    steps: move.steps,
    waves,
    total,
    attack,
    reshuffled: move.reshuffled,
  };
}
