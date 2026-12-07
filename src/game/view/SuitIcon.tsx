import type { Suit, TileKind } from "../engine";

/**
 * Hand-inked suit glyphs: bold ink silhouettes with white shine marks,
 * drawn on a 48×48 grid. Each suit has a distinct silhouette so tiles
 * read without relying on colour.
 */
const INK = "var(--ink)";
const SHINE = "var(--shine)";
const line = {
  fill: "none",
  stroke: SHINE,
  "stroke-linecap": "round",
} as const;

function Cups() {
  return (
    <>
      <path d="M11 11H37C37 23 31.5 29 24 29S11 23 11 11Z" fill={INK} />
      <path
        d="M15.5 14.5C16 18.5 17.5 21.5 20 23"
        {...line}
        stroke-width="2.5"
      />
      <rect x="21.5" y="28" width="5" height="8" fill={INK} />
      <path d="M14 41C14 36.5 18.5 35 24 35S34 36.5 34 41Z" fill={INK} />
      <path
        d="M40 24C42.2 27.2 42.6 29.6 40 31 37.4 29.6 37.8 27.2 40 24Z"
        fill={INK}
      />
    </>
  );
}

function Wands() {
  return (
    <>
      <path
        d="M13 39L35 9"
        stroke={INK}
        stroke-width="6"
        stroke-linecap="round"
      />
      <path d="M27 21C20.5 18 19 12.5 21 8.5 26.5 10 29 15 27 21Z" fill={INK} />
      <path
        d="M19.5 31C26.5 30.5 31 34 31.5 39 25.5 39.5 21 36 19.5 31Z"
        fill={INK}
      />
      <path d="M30 17.5L33 13.5" {...line} stroke-width="1.8" />
      <path
        d="M40 9l3-1.5M39 14.5l3.5.5M36 5l.5-3"
        {...line}
        stroke={INK}
        stroke-width="2"
      />
    </>
  );
}

function Swords() {
  return (
    <>
      <path d="M24 4L28.5 9.5V30H19.5V9.5Z" fill={INK} />
      <path d="M22.5 11.5V26.5" {...line} stroke-width="2" />
      <rect x="12" y="29" width="24" height="4.5" rx="2.25" fill={INK} />
      <rect x="21.5" y="33" width="5" height="7.5" fill={INK} />
      <circle cx="24" cy="42.5" r="3.5" fill={INK} />
    </>
  );
}

function Pentacles() {
  return (
    <>
      <circle cx="24" cy="24" r="17" fill={INK} />
      <polygon
        points="24,13 30.5,32.9 13.5,20.6 34.5,20.6 17.5,32.9"
        fill="none"
        stroke={SHINE}
        stroke-width="2.4"
        stroke-linejoin="round"
      />
      <path d="M11.5 19C12.5 15 15 12 18.5 10.5" {...line} stroke-width="2.2" />
    </>
  );
}

/** The wild: an all-seeing eye, light on an ink tile. */
function Eye() {
  return (
    <>
      <path
        d="M24 7V11.5M13 10.5L15.5 14M35 10.5L32.5 14"
        {...line}
        stroke-width="2.6"
      />
      <path
        d="M5 26C12 14.5 36 14.5 43 26 36 37.5 12 37.5 5 26Z"
        fill={SHINE}
      />
      <circle cx="24" cy="26" r="8" fill="var(--wild-iris)" />
      <circle cx="24" cy="26" r="4" fill={INK} />
      <circle cx="21.5" cy="23.5" r="1.6" fill={SHINE} />
    </>
  );
}

/** Lightning flicks around the edge of a spark tile. */
function Flicks() {
  return (
    <path
      class="suit-icon__flicks"
      d="M3 9l3 2.5-1.5 1L8 15M45 9l-3 2.5 1.5 1L40 15M3 39l3-2.5-1.5-1L8 33M45 39l-3-2.5 1.5-1L40 33"
      fill="none"
      stroke={INK}
      stroke-width="2.6"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  );
}

const GLYPHS: Record<Suit, () => preact.JSX.Element> = {
  cups: Cups,
  wands: Wands,
  swords: Swords,
  pentacles: Pentacles,
};

export function SuitIcon({ suit, kind }: { suit: Suit; kind?: TileKind }) {
  const Glyph = kind === "wild" ? Eye : GLYPHS[suit];
  return (
    <svg class="suit-icon" viewBox="0 0 48 48" aria-hidden="true">
      <Glyph />
      {kind === "spark" && <Flicks />}
    </svg>
  );
}
