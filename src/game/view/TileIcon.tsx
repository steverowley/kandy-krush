import type { Suit, TileKind } from "../engine";

/**
 * Tiles as bold cream silhouettes on a solid plate, on a 48×48 grid. Each
 * type owns a plate colour and a plate shape, so the board reads at a
 * glance, and still reads without colour.
 */
const CREAM = "var(--cream)";
const CUT = "var(--plate)";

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

/** The plate behind each silhouette. */
const PLATES: Record<Suit | "wild", string> = {
  sword: "M24 1.5 46.5 24 24 46.5 1.5 24Z",
  shield: "M9 4H39Q44 4 44 9V39Q44 44 39 44H9Q4 44 4 39V9Q4 4 9 4Z",
  potion: "M24 2.5A21.5 21.5 0 1 1 24 45.5 21.5 21.5 0 1 1 24 2.5Z",
  coin: "M13 4H35L45.5 24 35 44H13L2.5 24Z",
  wild: "M24 1 30.5 10 41 7 38 17.5 47 24 38 30.5 41 41 30.5 38 24 47 17.5 38 7 41 10 30.5 1 24 10 17.5 7 7 17.5 10Z",
};

export function TileIcon({ suit, kind }: { suit: Suit; kind?: TileKind }) {
  const Icon = kind === "wild" ? Gem : ICONS[suit];
  const type = kind === "wild" ? "wild" : suit;
  return (
    <svg
      class={`tile-icon tile-icon--${type}`}
      viewBox="0 0 48 48"
      aria-hidden="true"
    >
      <path class="tile-icon__plate" d={PLATES[type]} />
      <g transform="translate(24 24) scale(1.12) translate(-24 -24)">
        <Icon />
      </g>
      {kind === "bomb" && (
        <g class="tile-icon__fuse">
          <path d={PLATES[type]} />
          <circle cx="39" cy="9" r="5.5" />
          <path d="M39 1V4M47 9H44M44.7 3.3 42.6 5.4" />
        </g>
      )}
    </svg>
  );
}
