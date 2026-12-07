import { Rays } from "../../art/Rays";
import type { Suit, TileKind } from "../engine";

/**
 * Suit tiles as small engravings on a 48×48 grid: thin even lines,
 * hatching, and one solid mass or the red spot colour per suit, so each
 * suit has its own weight: black chalice, red pentacle, open sword,
 * sprouting wand.
 */
const INK = "var(--ink)";
const PAPER = "var(--paper)";
const RED = "var(--accent)";
const line = {
  fill: "none",
  stroke: INK,
  "stroke-width": 1.3,
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
} as const;
const fine = { ...line, "stroke-width": 0.75 } as const;

function Cups() {
  return (
    <>
      {/* Bowl in solid ink with engraved highlights */}
      <path
        d="M12.5 8H35.5C35.5 19.5 30.5 25 24 25S12.5 19.5 12.5 8Z"
        fill={INK}
      />
      <path d="M11 8H37" {...line} stroke-width="1.6" />
      <path
        d="M15.5 11C15.8 15.5 17.3 19 19.8 21.4M18 11.5C18.2 14.5 19 17 20.4 18.8"
        {...fine}
        stroke={PAPER}
      />
      {/* Stem with knop */}
      <path d="M22.6 25V35M25.4 25V35" {...line} stroke-width="1.1" />
      <ellipse cx="24" cy="30" rx="3.6" ry="1.9" fill={INK} />
      {/* Foot */}
      <path
        d="M16 40.5C16 37 19.5 35.5 24 35.5S32 37 32 40.5Z"
        {...line}
        fill={PAPER}
      />
      <path d="M14 40.5H34" {...line} stroke-width="1.6" />
      <path d="M27 37.4L28.6 39.6M29.2 38L30.4 39.7" {...fine} />
    </>
  );
}

function Wands() {
  const leaf = (x: number, y: number, a: number) => (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <path
        d="M0 0C2.6-3 7.4-3 10 0 7.4 3 2.6 3 0 0Z"
        {...line}
        fill={PAPER}
        stroke-width="1"
      />
      <path d="M1 0H8.4" {...fine} stroke-width="0.6" />
    </g>
  );
  return (
    <g transform="rotate(35 24 24)">
      {/* Staff with grain and knots */}
      <path
        d="M22.4 6H25.6L25.2 44H22.8Z"
        {...line}
        fill={PAPER}
        stroke-width="1.1"
      />
      <path d="M24 10V17M23.8 26V33" {...fine} stroke-width="0.6" />
      <path d="M22.6 21.5Q24 20.4 25.4 21.5M22.8 37Q24 36 25.2 37" {...fine} />
      {leaf(25.4, 14, -40)}
      {leaf(22.6, 24, -140)}
      {leaf(25.3, 31, -35)}
      {/* Sprouting crown */}
      {leaf(24, 6, -90)}
      {leaf(24, 6.5, -130)}
      {leaf(24, 6.5, -50)}
    </g>
  );
}

function Swords() {
  return (
    <>
      {/* Blade with fuller */}
      <path
        d="M24 2.5L27 6.5V29.5H21V6.5Z"
        {...line}
        fill={PAPER}
        stroke-width="1.1"
      />
      <path d="M24 8V27" {...fine} stroke-dasharray="2 1.6" />
      {/* Crossguard with ring terminals */}
      <path
        d="M13 29.5H35V32.5H13Z"
        {...line}
        fill={PAPER}
        stroke-width="1.1"
      />
      <circle
        cx="11"
        cy="31"
        r="2.2"
        {...line}
        fill={PAPER}
        stroke-width="1.1"
      />
      <circle
        cx="37"
        cy="31"
        r="2.2"
        {...line}
        fill={PAPER}
        stroke-width="1.1"
      />
      {/* Wrapped grip and pommel */}
      <path d="M22.2 32.5H25.8V40H22.2Z" fill={INK} />
      <path
        d="M22.2 34.5L25.8 33.4M22.2 36.8L25.8 35.7M22.2 39.1L25.8 38"
        {...fine}
        stroke={PAPER}
      />
      <path
        d="M24 40L26.6 43 24 46 21.4 43Z"
        {...line}
        fill={PAPER}
        stroke-width="1.1"
      />
    </>
  );
}

function Pentacles() {
  return (
    <>
      <circle cx="24" cy="24" r="18.5" {...line} stroke-width="1.1" />
      <circle
        cx="24"
        cy="24"
        r="16.2"
        fill="none"
        stroke={RED}
        stroke-width="3.6"
      />
      <circle cx="24" cy="24" r="14" {...line} stroke-width="1.1" />
      <polygon
        points="24,11 31.6,33.5 12.2,19.6 35.8,19.6 16.4,33.5"
        {...line}
        stroke-width="1.1"
      />
    </>
  );
}

/** The wild: an all-seeing eye in a ray halo, pale lines on a black tile. */
function Eye() {
  return (
    <>
      <Rays r1={14} r2={21} n={36} color={PAPER} width={0.7} />
      <path
        d="M9 24C15 16 33 16 39 24 33 32 15 32 9 24Z"
        fill={INK}
        stroke={PAPER}
        stroke-width="1.1"
      />
      <path
        d="M12 21.6C17 17.6 31 17.6 36 21.6"
        fill="none"
        stroke={PAPER}
        stroke-width="0.6"
      />
      <circle cx="24" cy="24" r="5.6" fill={RED} />
      <circle cx="24" cy="24" r="2.4" fill={INK} />
      <circle cx="22.4" cy="22.4" r="0.9" fill={PAPER} />
    </>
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
      {kind === "spark" && (
        <g class="suit-icon__rays">
          <Rays r1={19.5} r2={23.5} n={24} color={RED} width={1.1} />
        </g>
      )}
      <Glyph />
    </svg>
  );
}
