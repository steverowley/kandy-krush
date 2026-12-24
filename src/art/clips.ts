import type { AbilityId, MonsterKind } from "../game/fight";

/**
 * How monsters move. Each has one sheet of 16 poses, four to a row:
 *
 *   0 idle · 1 to 3 attack A (wind-up, strike, follow-through)
 *   4, 5 attack B · 6, 7 attack C (wind-up, strike)
 *   8 to 10 three flinches · 11 dazed
 *   12 to 15 its abilities (bosses' sheets hold their own two)
 */
export type Frame = readonly [pose: number, ms: number];

/** What is drawn over the monster while a clip plays (see Vfx.tsx). */
export type VfxKind =
  | "slash"
  | "burn"
  | "smash"
  | "bite"
  | "sweep"
  | "screech"
  | "hex"
  | "rage"
  | "heal"
  | "ward"
  | "split";

export type Clip = {
  frames: readonly Frame[];
  /** Milliseconds until the blow lands: damage shows on this beat. */
  impact: number;
  vfx?: VfxKind;
  /** Beat of a second blow, for swarms. */
  second?: number;
};

const IDLE = 0;
const DAZED = 11;
const FLINCHES = [8, 9, 10] as const;

type Swing = {
  windup: number;
  strike: number;
  after?: number;
  vfx: VfxKind;
};

/** Each kind's three attacks, and the mark each one leaves. */
const swings = (a: VfxKind, b: VfxKind, c: VfxKind): readonly Swing[] => [
  { windup: 1, strike: 2, after: 3, vfx: a },
  { windup: 4, strike: 5, vfx: b },
  { windup: 6, strike: 7, vfx: c },
];

const SWINGS: Record<MonsterKind["id"], readonly Swing[]> = {
  rat: swings("bite", "sweep", "sweep"),
  bat: swings("bite", "smash", "screech"),
  slime: swings("bite", "smash", "smash"),
  skeleton: swings("smash", "smash", "sweep"),
  mimic: swings("bite", "sweep", "smash"),
  wick: swings("smash", "burn", "smash"),
  angler: swings("bite", "sweep", "screech"),
  toad: swings("smash", "smash", "screech"),
  hound: swings("bite", "sweep", "smash"),
  crow: swings("smash", "sweep", "smash"),
};

const BOSS_SWINGS: Partial<Record<MonsterKind["id"], readonly Swing[]>> = {
  rat: swings("smash", "sweep", "bite"),
  slime: swings("bite", "smash", "bite"),
  skeleton: swings("smash", "sweep", "smash"),
};

export const ATTACKS = 3;

const swingsOf = (kind: MonsterKind) =>
  (kind.boss && BOSS_SWINGS[kind.id]) || SWINGS[kind.id];

/** Which poses show an ability. Bosses draw their own; elites share four. */
export function abilityPoses(
  kind: MonsterKind,
  id: AbilityId,
): readonly number[] {
  if (!kind.boss)
    return {
      swarm: [12],
      curse: [13],
      enrage: [14],
      ward: [15],
      regen: [15],
      divide: [15],
    }[id];
  // A boss's first ability is on poses 12 and 13, its second on 14 and 15.
  return kind.abilities?.[0] === id ? [12, 13] : [14, 15];
}

/** A number under `n` that isn't `last`, so nothing plays twice running. */
export function another(n: number, last: number, random = Math.random): number {
  const pick = Math.floor(random() * (n - 1));
  return pick >= last && last >= 0 ? pick + 1 : pick;
}

/** The pose held while an attack is one move away: a warning. */
export const windupPose = (kind: MonsterKind, attack: number): number =>
  swingsOf(kind)[attack]!.windup;

/** An attack, dressed with whatever the monster's abilities add to it. */
export function attackClip(
  kind: MonsterKind,
  attack: number,
  how: { bites?: number; drained?: number; enraged?: boolean } = {},
): Clip {
  const s = swingsOf(kind)[attack]!;
  if (how.enraged) {
    const rage = abilityPoses(kind, "enrage");
    const hit = rage[rage.length - 1]!;
    return {
      frames: [
        [rage.length > 1 ? rage[0]! : s.windup, 260],
        [hit, 340],
        [s.after ?? IDLE, 180],
      ],
      impact: 260,
      vfx: "rage",
    };
  }
  if (how.drained)
    return {
      frames: [
        [abilityPoses(kind, "curse")[0]!, 380],
        [s.windup, 110],
        [s.strike, 260],
        [s.after ?? s.strike, 160],
      ],
      impact: 490,
      vfx: "hex",
    };
  if (how.bites) {
    const more = abilityPoses(kind, "swarm");
    return {
      frames: [
        [s.windup, 190],
        [s.strike, 210],
        ...more.map((pose): Frame => [pose, 420 / more.length]),
        [s.after ?? IDLE, 140],
      ],
      impact: 190,
      second: more.length > 1 ? 610 : 400,
      vfx: s.vfx,
    };
  }
  return {
    frames: [
      [s.windup, 210],
      [s.strike, 260],
      [s.after ?? s.strike, s.after ? 260 : 90],
    ],
    impact: 210,
    vfx: s.vfx,
  };
}

/** Taking a hit. A heavy one leaves it dazed for a moment. */
export function flinchClip(
  which: number,
  heavy: boolean,
  /** The mark it leaves; null when an ability draws its own. */
  vfx: VfxKind | null = "slash",
): Clip {
  const pose = FLINCHES[which]!;
  return {
    frames: heavy
      ? [
          [pose, 260],
          [DAZED, 340],
        ]
      : [[pose, 240]],
    impact: 0,
    vfx: vfx ?? undefined,
  };
}

export const FLINCH_COUNT = FLINCHES.length;

/** Divide, Bone Ward or Regenerate going off. */
export function abilityClip(
  kind: MonsterKind,
  id: "divide" | "ward" | "regen",
): Clip {
  const poses = abilityPoses(kind, id);
  const ms = id === "regen" ? 300 : 420;
  return {
    frames: poses.map((p): Frame => [p, ms]),
    impact: 0,
    vfx: id === "divide" ? "split" : id === "ward" ? "ward" : "heal",
  };
}

export const lengthOf = (clip: Clip): number =>
  clip.frames.reduce((sum, [, ms]) => sum + ms, 0);
