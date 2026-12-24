import type { Suit, TileKind } from "../engine";

/**
 * Tiles as flat cream silhouettes inside a thin diamond frame, on a
 * 48×48 grid. The frame, the tick marks and the corner crosses are
 * chalked in the tile type's own colour; the silhouettes differ in shape
 * too, so the board reads for colour-blind players.
 */
const CREAM = "var(--cream)";
const CUT = "var(--night)";

function Sword() {
  return (
    <>
      <path d="M24 9L27.5 13.5V29H20.5V13.5Z" fill={CREAM} />
      <rect x="15" y="28.5" width="18" height="4.2" rx="2.1" fill={CREAM} />
      <rect x="22" y="32" width="4" height="5.5" fill={CREAM} />
      <circle cx="24" cy="39" r="2.6" fill={CREAM} />
      <path
        d="M24 14V26"
        stroke={CUT}
        stroke-width="1.4"
        stroke-linecap="round"
      />
    </>
  );
}

function Shield() {
  return (
    <>
      <path
        d="M24 10.5C28.5 12.6 31.5 13 35 13 35 25 31 32.5 24 37.5 17 32.5 13 25 13 13 16.5 13 19.5 12.6 24 10.5Z"
        fill={CREAM}
      />
      <path
        d="M18 20.5L24 25.5 30 20.5"
        fill="none"
        stroke={CUT}
        stroke-width="2.4"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </>
  );
}

function Potion() {
  return (
    <>
      <rect x="19.5" y="11" width="9" height="4.5" rx="1.5" fill={CREAM} />
      <rect x="21.3" y="15" width="5.4" height="7" fill={CREAM} />
      <circle cx="24" cy="29" r="9.5" fill={CREAM} />
      <path
        d="M16.5 28.5Q20.25 26 24 28.5T31.5 28.5"
        fill="none"
        stroke={CUT}
        stroke-width="1.8"
        stroke-linecap="round"
      />
      <circle cx="26.5" cy="33" r="1.6" fill={CUT} />
    </>
  );
}

function Coin() {
  return (
    <>
      <circle cx="24" cy="24" r="11" fill={CREAM} />
      <circle
        cx="24"
        cy="24"
        r="7.6"
        fill="none"
        stroke={CUT}
        stroke-width="1.6"
      />
      <path d="M24 19.5L27.5 24 24 28.5 20.5 24Z" fill={CUT} />
    </>
  );
}

/** The wild: a cut gem that counts as every type. */
function Gem() {
  return (
    <>
      <path d="M18 14H30L35.5 21 24 36 12.5 21Z" fill={CREAM} />
      <path
        d="M12.5 21H35.5M20.5 21 24 14 27.5 21 24 36 20.5 21Z"
        fill="none"
        stroke={CUT}
        stroke-width="1.3"
        stroke-linejoin="round"
      />
    </>
  );
}

const ICONS: Record<Suit, () => preact.JSX.Element> = {
  sword: Sword,
  shield: Shield,
  potion: Potion,
  coin: Coin,
};

export function TileIcon({ suit, kind }: { suit: Suit; kind?: TileKind }) {
  const Icon = kind === "wild" ? Gem : ICONS[suit];
  const colour = `var(--${kind === "wild" ? "wild" : suit})`;
  return (
    <svg class="tile-icon" viewBox="0 0 48 48" aria-hidden="true">
      <g
        class="tile-icon__chalk"
        fill="none"
        stroke={colour}
        stroke-width="1.4"
        stroke-linecap="round"
      >
        <path class="tile-icon__frame" d="M24 2.5L45.5 24 24 45.5 2.5 24Z" />
        <path d="M24 5.5V8M24 40V42.5M5.5 24H8M40 24H42.5" />
        <path d="M6 6L9 9M9 6L6 9M39 39L42 42M42 39L39 42M42 6L39 9M6 42L9 39" />
      </g>
      {kind === "bomb" && (
        <path
          class="tile-icon__fuse"
          d="M24 7L41 24 24 41 7 24Z"
          fill="none"
          stroke={colour}
          stroke-width="2.4"
          stroke-dasharray="3 3"
        />
      )}
      <Icon />
    </svg>
  );
}
