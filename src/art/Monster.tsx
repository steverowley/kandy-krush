import type { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { MonsterKind } from "../game/fight";
import { Vfx } from "./Vfx";
import type { Clip } from "./clips";
import { GLOW, SHEET } from "./sheets";
import "./Monster.css";

const sheetId = (kind: MonsterKind) =>
  kind.boss ? (`${kind.id}-boss` as const) : kind.id;

/** The picture to fetch early for the next floor. */
export const monsterArt = (kind: MonsterKind): string =>
  SHEET[sheetId(kind)] ?? SHEET[kind.id]!;

export type Mood = "idle" | "looming" | "slain";

/** A clip to play once. A new `id` starts it, cutting off the last. */
export type Act = { id: number; clip: Clip };

/** The monster, standing in the room. */
export function Monster({
  kind,
  mood,
  rest = 0,
  act,
  children,
}: {
  kind: MonsterKind;
  mood: Mood;
  /** The pose it holds between clips. */
  rest?: number;
  act: Act | null;
  /** The hero's abilities, drawn over it. */
  children?: ComponentChildren;
}) {
  const [step, setStep] = useState(-1);

  // Walk through the clip's frames, then back to resting.
  useEffect(() => {
    if (!act) return;
    let timer: ReturnType<typeof setTimeout>;
    const show = (i: number) => {
      const frame = act.clip.frames[i];
      setStep(frame ? i : -1);
      if (frame) timer = setTimeout(() => show(i + 1), frame[1]);
    };
    show(0);
    return () => clearTimeout(timer);
  }, [act]);

  const pose = act?.clip.frames[step]?.[0] ?? rest;
  const key = step >= 0 && act ? `${act.id}:${step}` : `rest:${rest}`;
  const at = {
    backgroundPosition: `${((pose % 4) * 100) / 3}% ${(Math.floor(pose / 4) * 100) / 3}%`,
  };
  const id = sheetId(kind);

  return (
    <div
      class={[
        "monster",
        `monster--${kind.id}`,
        `is-${mood}`,
        step >= 0 && "is-acting",
        kind.boss && "monster--boss",
        kind.elite && "monster--elite",
      ]
        .filter(Boolean)
        .join(" ")}
      role="img"
      aria-label={kind.name}
    >
      <div class="monster__stage">
        <div class="monster__aura" />
        {/* Re-keyed on each pose, so each one lands with a little squash. */}
        <div key={key} class="monster__pose" data-pose={pose}>
          <div
            class="monster__art"
            style={{ backgroundImage: `url(${monsterArt(kind)})`, ...at }}
          />
          <div
            class="monster__bloom"
            style={{
              backgroundImage: `url(${GLOW[id] ?? GLOW[kind.id]!})`,
              ...at,
            }}
          />
        </div>
        {act?.clip.vfx && step >= 0 && (
          <Vfx key={act.id} kind={act.clip.vfx} clip={act.clip} />
        )}
        {children}
      </div>
    </div>
  );
}
