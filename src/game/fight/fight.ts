import {
  convertTiles,
  newGame,
  plantBomb,
  randomCells,
  roll,
  strikeTiles,
  trySwap,
  type Aftermath,
  type Tile,
  type CascadeStep,
  type Cell,
  type GameState,
  type Suit,
} from "../engine";
import { createRng, pick } from "../engine/rng";
import { CLASS_FOCUS, CLASSES, type ClassId } from "./classes";
import { XP_PER_TILE } from "./levels";
import {
  ECHO_WAVES,
  EMBER_TILES,
  FANG_TILES,
  FRENZY_PROC_CAP,
  PROC_CAP,
  PROC_CHANCE,
  STORM_TILES,
  type RelicId,
} from "./relics";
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
  /** Smoke Bomb: already used against the coming attack. */
  smoked?: boolean;
  /** XP earned this run: every matched tile is worth some. */
  xp?: number;
  /** The level reached (and paid out in skills) so far. */
  level?: number;
  /** XP multiplier from permanent upgrades. */
  xpRate?: number;
  /** Relics carried, won from elites and bosses. */
  relics?: RelicId[];
  /** The Overdrive meter, 0 to 100. Big chains and relics fill it. */
  overdrive?: number;
  /** Overdrive: moves of frenzy left (relics fire twice as often, tiles hit twice as hard). */
  frenzy?: number;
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

/** What "a share of the monster's health" means: its health before the surge. */
export const shareBase = (m: MonsterKind): number => m.baseHp ?? m.maxHp;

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
  /** The Grave Bell has rung this fight. */
  rung?: boolean;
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
  /** Health the hero lost: never more than WORST_BLOW of the maximum. */
  taken: number;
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
      /** Relic effects that went off this move. */
      procs: number;
      /** Echo Stone: damage of the first wave, struck again. */
      echo: number;
      /** XP earned this move. */
      xp: number;
      /** The Overdrive meter filled this move: frenzy starts. */
      surged: boolean;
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

/** Deeper cascade waves hit harder: ×1, ×1.25, ×1.5… up to ×3. */
export const MAX_WAVE_FACTOR = 3;

export function waveFactor(depth: number): number {
  return Math.min(MAX_WAVE_FACTOR, 1 + 0.25 * (depth - 1));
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
  const frenzy = (hero.frenzy ?? 0) > 0 ? FRENZY_POWER : 1;
  for (const group of step.matches) {
    let power =
      (TILE_POWER[group.suit] + (hero.bonus?.[group.suit] ?? 0)) * frenzy;
    if (group.suit === focus) power *= CLASS_FOCUS;
    if (group.suit === "sword") power *= swords;
    fx[EFFECT_OF[group.suit]] += Math.round(
      group.cells.length * power * factor,
    );
    // The Rogue's coins and the Knight's shields strike as well. The
    // Knight's hit harder the more armour he's carrying (Bulwark).
    if (group.suit === focus && cls?.strike) {
      const strike =
        (cls.strike + hero.armour * (cls.strikeArmour ?? 0)) * frenzy;
      fx.damage += Math.round(group.cells.length * strike * factor);
    }
  }
  fx.damage +=
    step.bombBlasts * (BOMB_DAMAGE + perRank(hero, "volatile", VOLATILE));
  fx.heal += Math.round(fx.damage * perRank(hero, "bloodlust", BLOODLUST));
  return fx;
}

/**
 * The most one move can do for the hero, as a share of max health: heal
 * this much, and add this much armour. Damage has no such limit. Without
 * one, a long chain refills everything every move, and the only attack
 * that matters is one that kills outright.
 */
export const RECOVERY = 0.15;
/** The most armour a hero can carry, as a share of max health. */
export const ARMOUR_CAP = 1;

/**
 * The most health one attack can take, as a share of max health. A full-
 * health hero always survives the first blow, so a death is never a
 * single surprise.
 */
export const WORST_BLOW = 0.75;

/** What this hero can heal and block, at most. */
export function limits(hero: Hero): {
  heal: number;
  gain: number;
  armour: number;
} {
  const guard = (hero.cls && CLASSES[hero.cls].guard) || 1;
  return {
    heal: Math.ceil(hero.maxHp * RECOVERY),
    gain: Math.ceil(hero.maxHp * RECOVERY * guard),
    armour: Math.round(hero.maxHp * ARMOUR_CAP * guard),
  };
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
  const ready: Hero = { ...hero, armour: startingArmour(hero) };
  delete ready.smoked;
  return {
    game: newGame(seed),
    hero: ready,
    monster: { ...chosen, hp: chosen.maxHp, countdown: chosen.every },
    status: "fighting",
  };
}

/** The player's swap, its effects, then the monster's reply. Pure. */
export function playTurn(state: FightState, a: Cell, b: Cell): TurnResult {
  if (state.status !== "fighting") return { ok: false, reason: "over" };
  const move = trySwap(state.game, a, b);
  if (!move.ok) return move;

  const chain = runRelics(move.state, move.steps, state);
  const steps = chain.steps;
  const waves = steps.map((step) => effectsOfWave(step, state.hero));
  const total = waves.reduce(
    (sum, w) => ({
      damage: sum.damage + w.damage,
      armour: sum.armour + w.armour,
      heal: sum.heal + w.heal,
      gold: sum.gold + w.gold,
    }),
    none(),
  );
  total.damage += chain.echo;
  // However long the chain, one move only restores so much.
  const most = limits(state.hero);
  total.heal = Math.min(total.heal, most.heal);
  total.armour = Math.min(
    total.armour,
    most.gain,
    Math.max(0, most.armour - state.hero.armour),
  );

  const tiles: Partial<Record<Suit, number>> = {};
  let matched = 0;
  for (const step of steps)
    for (const group of step.matches) {
      tiles[group.suit] = (tiles[group.suit] ?? 0) + group.cells.length;
      matched += group.cells.length;
    }
  const xp = Math.round(matched * XP_PER_TILE * (state.hero.xpRate ?? 1));

  // Overdrive: chains and relic effects fill the meter; when it's full,
  // the next few moves are a frenzy.
  let overdrive = state.hero.overdrive ?? 0;
  let frenzy = state.hero.frenzy ?? 0;
  let surged = false;
  if (frenzy > 0) frenzy--;
  else {
    overdrive += OVERDRIVE_PER_WAVE * (steps.length - 1);
    overdrive += OVERDRIVE_PER_PROC * chain.procs;
    if (overdrive >= OVERDRIVE_FULL) {
      overdrive = 0;
      frenzy = FRENZY_MOVES;
      surged = true;
    }
  }

  const hero: Hero = {
    ...chargeSkills(state.hero, tiles),
    hp: Math.min(state.hero.maxHp, state.hero.hp + total.heal),
    armour: state.hero.armour + total.armour,
    gold: state.hero.gold + total.gold,
    xp: (state.hero.xp ?? 0) + xp,
    overdrive,
    frenzy,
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
          Math.round(shareBase(monster) * perRank(hero, "poison", POISON)),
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
    const taken = Math.min(
      damage - blocked,
      Math.ceil(hero.maxHp * WORST_BLOW),
    );
    hero.hp = Math.max(0, hero.hp - taken);
    monster.countdown = monster.every;
    delete hero.smoked;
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
    attack = { damage, blocked, taken, riposte, mended };
    if (has(monster, "swarm")) attack.bites = 2;
    if (drained) attack.drained = drained;
    if (hero.hp === 0) status = "lost";
    else if (monster.hp === 0) status = "won";
  }

  return {
    ok: true,
    state: { game: chain.game, hero, monster, status, rung: chain.rung },
    steps,
    waves,
    total,
    poison,
    warded,
    events,
    procs: chain.procs,
    echo: chain.echo,
    xp,
    surged,
    attack,
    reshuffled: move.reshuffled,
  };
}

/** Overdrive: how the meter fills, and what a frenzy does. */
export const OVERDRIVE_FULL = 100;
export const OVERDRIVE_PER_WAVE = 6;
export const OVERDRIVE_PER_PROC = 5;
export const FRENZY_MOVES = 3;
export const FRENZY_POWER = 2;
/** The Grave Bell rings when the monster drops to this share of its health. */
export const BELL_AT = 0.25;

type Chain = {
  game: GameState;
  steps: CascadeStep[];
  procs: number;
  echo: number;
  rung: boolean;
};

/**
 * Let the hero's relics react to a move's cascade. Each wave can set
 * relics off; their effects clear tiles, which cascade into new waves,
 * which can set off more relics, up to a cap per move. New waves follow
 * the ones already played, on the board as it now stands. Pure.
 */
function runRelics(
  start: GameState,
  first: CascadeStep[],
  state: FightState,
): Chain {
  const { hero, monster } = state;
  const relics = new Set(hero.relics ?? []);
  // The bell rings at most once per move (every move, while it's low).
  let rung = false;
  if (relics.size === 0)
    return { game: start, steps: first, procs: 0, echo: 0, rung };

  const frenzied = (hero.frenzy ?? 0) > 0;
  const boost = frenzied ? 2 : 1;
  const cap = frenzied ? FRENZY_PROC_CAP : PROC_CAP;
  let game = start;
  const steps = [...first];
  let procs = 0;
  let dealt = 0;

  const depth = () => steps[steps.length - 1]!.depth + 1;
  const chance = (p: number) => {
    const r = roll(game, Math.min(1, p * boost));
    game = r.state;
    return r.hit;
  };
  const pickCells = (n: number, keep?: (t: Tile) => boolean) => {
    const r = randomCells(game, n, keep);
    game = r.state;
    return r.cells;
  };
  const apply = (after: Aftermath) => {
    game = after.state;
    steps.push(...after.steps);
    procs++;
  };

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i]!;
    dealt += effectsOfWave(step, hero).damage;

    if (
      procs < cap &&
      relics.has("storm") &&
      !step.proc &&
      step.matches.some((g) => g.cells.length >= 4) &&
      chance(PROC_CHANCE.storm)
    )
      apply(strikeTiles(game, pickCells(STORM_TILES), depth(), "storm"));

    if (procs < cap && relics.has("ember") && chance(PROC_CHANCE.ember))
      apply(strikeTiles(game, pickCells(EMBER_TILES), depth(), "ember"));

    if (relics.has("mirror"))
      for (let b = 0; b < Math.min(2, step.bombBlasts); b++) {
        if (procs >= cap || !chance(PROC_CHANCE.mirror)) continue;
        const [cell] = pickCells(1, (t) => t.kind !== "bomb");
        const armed = cell && plantBomb(game, cell);
        if (armed) apply(strikeTiles(armed, [cell], depth(), "mirror"));
      }

    if (
      procs < cap &&
      relics.has("fang") &&
      step.matches.some((g) => g.suit === "coin") &&
      chance(PROC_CHANCE.fang)
    )
      apply(
        convertTiles(
          game,
          pickCells(FANG_TILES, (t) => !t.kind),
          "wild",
          depth(),
        ),
      );

    // Once the cascade has played out: the Grave Bell, once per move.
    if (i === steps.length - 1 && relics.has("bell") && !rung && procs < cap) {
      const left = monster.hp - dealt;
      if (left > 0 && left <= monster.maxHp * BELL_AT) {
        rung = true;
        const swords: Cell[] = [];
        game.board.tiles.forEach((t, j) => {
          if (t?.suit === "sword")
            swords.push({
              row: Math.floor(j / game.board.cols),
              col: j % game.board.cols,
            });
        });
        apply(strikeTiles(game, swords, depth(), "bell"));
      }
    }
  }

  const echo = relics.has("echo") && steps.length >= ECHO_WAVES ? dealt : 0;
  return { game, steps, procs, echo, rung };
}
