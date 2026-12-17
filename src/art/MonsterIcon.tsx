import type { MonsterKind } from "../game/fight";

/**
 * Monsters as cream silhouettes with red eyes, inside a diamond frame
 * with red chalk marks — red is the colour of danger. 80×80 grid.
 */
const CREAM = "var(--cream)";
const CUT = "var(--night)";
const RED = "var(--red)";

function Rat() {
  return (
    <>
      <path
        d="M58 47C70 48 72 38 66 34"
        fill="none"
        stroke={CREAM}
        stroke-width="2.6"
        stroke-linecap="round"
      />
      <ellipse cx="44" cy="46" rx="16" ry="10.5" fill={CREAM} />
      <path d="M33 40 14 48 33 54Z" fill={CREAM} />
      <circle cx="32" cy="38" r="5" fill={CREAM} />
      <circle cx="32" cy="38" r="2.2" fill={CUT} />
      <path
        d="M36 55V60M50 55V60"
        stroke={CREAM}
        stroke-width="3"
        stroke-linecap="round"
      />
      <circle cx="24.5" cy="46" r="1.8" fill={RED} />
      <circle cx="14.5" cy="48" r="1.4" fill={CUT} />
    </>
  );
}

function Bat() {
  const wing =
    "M35 40C27 30 17 29 10 35 14 37 16 41 16 46 20 43 24 44 26 49 28 45 32 44 35 47Z";
  return (
    <>
      <path d={wing} fill={CREAM} />
      <path d={wing} fill={CREAM} transform="matrix(-1 0 0 1 80 0)" />
      <ellipse cx="40" cy="44" rx="6.5" ry="9" fill={CREAM} />
      <circle cx="40" cy="33" r="6" fill={CREAM} />
      <path d="M35 30 34.5 22 39 28ZM45 30 45.5 22 41 28Z" fill={CREAM} />
      <circle cx="37.6" cy="33" r="1.5" fill={RED} />
      <circle cx="42.4" cy="33" r="1.5" fill={RED} />
      <path
        d="M38.5 37L39.2 39 40 37.4 40.8 39 41.5 37"
        fill="none"
        stroke={CUT}
        stroke-width="0.9"
      />
    </>
  );
}

function Slime() {
  return (
    <>
      <path
        d="M20 60C19 42 29 24 40 24 51 24 61 42 60 60 56 58 53 62 49 60 45 63 41 58 37 61 33 58 27 63 20 60Z"
        fill={CREAM}
      />
      <path
        d="M27 62V67M45 62V65"
        stroke={CREAM}
        stroke-width="3"
        stroke-linecap="round"
      />
      <circle cx="34" cy="42" r="2.4" fill={RED} />
      <circle cx="46" cy="42" r="2.4" fill={RED} />
      {/* Angry brows and a toothy maw */}
      <path
        d="M30 37.5 37.5 40.5M50 37.5 42.5 40.5"
        stroke={CUT}
        stroke-width="2"
        stroke-linecap="round"
      />
      <path d="M30 48Q40 60 50 48Z" fill={CUT} />
      <path
        d="M32.5 48.6 35 52.5 37.5 48.6ZM42.5 48.6 45 52.5 47.5 48.6Z"
        fill={CREAM}
      />
      <circle cx="30" cy="33" r="2" fill={CUT} />
      <circle cx="52" cy="53" r="1.4" fill={CUT} />
    </>
  );
}

function Skeleton() {
  return (
    <>
      <circle cx="40" cy="32" r="14" fill={CREAM} />
      <path
        d="M31 40H49V48C49 50 47 51 45 51H35C33 51 31 50 31 48Z"
        fill={CREAM}
      />
      <path
        d="M30.5 31C31 27 35.5 26 37.5 28.5 38 32 36 35.5 33.5 35.5 31.5 35.5 30.3 33.5 30.5 31ZM49.5 31C49 27 44.5 26 42.5 28.5 42 32 44 35.5 46.5 35.5 48.5 35.5 49.7 33.5 49.5 31ZM40 36.5 38 41H42Z"
        fill={CUT}
      />
      <circle cx="34" cy="31.5" r="1.4" fill={RED} />
      <circle cx="46" cy="31.5" r="1.4" fill={RED} />
      <path
        d="M35.5 44V50M38.5 44V50M41.5 44V50M44.5 44V50"
        stroke={CUT}
        stroke-width="1.2"
      />
      {/* Neck and ribs */}
      <path d="M38 51H42V56H38Z" fill={CREAM} />
      <path
        d="M28 59Q40 55 52 59M29 64Q40 60 51 64M31 69Q40 65 49 69"
        fill="none"
        stroke={CREAM}
        stroke-width="3"
        stroke-linecap="round"
      />
      <path
        d="M40 56V71"
        stroke={CREAM}
        stroke-width="3"
        stroke-linecap="round"
      />
    </>
  );
}

const ART: Record<MonsterKind["id"], () => preact.JSX.Element> = {
  rat: Rat,
  bat: Bat,
  slime: Slime,
  skeleton: Skeleton,
};

/** Where each kind wears a crown: base centre, size and tilt. */
const CROWN_AT: Record<
  MonsterKind["id"],
  [x: number, y: number, size: number, tilt: number]
> = {
  rat: [23, 41.5, 0.6, -22],
  bat: [40, 25, 0.7, 0],
  slime: [40, 27, 1, 0],
  skeleton: [40, 20, 1, 0],
};

/** A bone-white crown with red jewels, worn by a boss. */
function Crown({ on }: { on: MonsterKind["id"] }) {
  const [x, y, size, tilt] = CROWN_AT[on];
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${tilt}) scale(${size}) translate(-40 -19)`}
    >
      <path
        d="M29 19 31 9 36 14 40 6 44 14 49 9 51 19Z"
        fill={CREAM}
        stroke={CUT}
        stroke-width="1"
        stroke-linejoin="round"
      />
      <circle cx="36" cy="16" r="1.3" fill={RED} />
      <circle cx="40" cy="15" r="1.5" fill={RED} />
      <circle cx="44" cy="16" r="1.3" fill={RED} />
    </g>
  );
}

export function MonsterIcon({ kind }: { kind: MonsterKind }) {
  const Art = ART[kind.id];
  return (
    <svg
      class="monster-icon"
      viewBox="0 0 80 80"
      role="img"
      aria-label={kind.name}
    >
      <g fill="none" stroke-linecap="round">
        <path
          d="M40 2L78 40 40 78 2 40Z"
          stroke="var(--line)"
          stroke-width="1.4"
        />
        <path
          d="M40 7V12M40 68V73M7 40H12M68 40H73M10 10L15 15M15 10L10 15M65 65L70 70M70 65L65 70M70 10L65 15M10 70L15 65"
          stroke={RED}
          stroke-width="1.6"
        />
      </g>
      <Art />
      {(kind.boss || kind.elite) && <Crown on={kind.id} />}
    </svg>
  );
}
