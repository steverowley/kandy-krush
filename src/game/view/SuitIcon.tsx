import { Rays } from "../../art/Rays";
import type { Suit, TileKind } from "../engine";

/**
 * Fine-line engraved suit glyphs on a 48×48 grid: thin even strokes,
 * one solid black mass or the red spot colour per suit. Each suit has a
 * different visual weight so tiles read at a glance without colour:
 * cups = solid black, pentacles = red, swords = open line, wands = leafy.
 */
const INK = "var(--ink)";
const PAPER = "var(--paper)";
const RED = "var(--accent)";
const thin = {
  fill: "none",
  stroke: INK,
  "stroke-width": 1.8,
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
} as const;

function Cups() {
  return (
    <>
      <path d="M11 10H37C37 22 31.5 28 24 28S11 22 11 10Z" fill={INK} />
      <path d="M8.5 10H39.5" {...thin} stroke-width="2.4" />
      <path d="M15.5 13.5C16 17 17.5 20 20 22" {...thin} stroke={PAPER} />
      <rect x="21.75" y="27" width="4.5" height="9" fill={INK} />
      <path d="M15 41C15 37 19 35.5 24 35.5S33 37 33 41Z" fill={INK} />
      <path d="M12 44H36" {...thin} />
    </>
  );
}

function Wands() {
  const leaf = (x: number, y: number, angle: number) => (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path d="M0 0C3 -4 9 -4 12 0 9 4 3 4 0 0Z" {...thin} fill={PAPER} />
      <path d="M1 0H10" {...thin} stroke-width="1.2" />
    </g>
  );
  return (
    <>
      <path d="M12 42L36 6" {...thin} stroke-width="2.6" />
      {leaf(27, 20, -120)}
      {leaf(23, 25, -20)}
      {leaf(19, 32, -130)}
      {leaf(31, 13, -10)}
      <circle cx="36" cy="6" r="2.2" fill={INK} />
    </>
  );
}

function Swords() {
  return (
    <>
      <path d="M24 3L27.5 8V31H20.5V8Z" {...thin} fill={PAPER} />
      <path
        d="M24 9V28"
        {...thin}
        stroke-width="1.2"
        stroke-dasharray="2.5 2"
      />
      <path d="M11 31.5H37" {...thin} stroke-width="3.2" />
      <path
        d="M22 33.5V40.5M26 33.5V40.5M22 36H26M22 38.5H26"
        {...thin}
        stroke-width="1.4"
      />
      <circle cx="24" cy="43" r="2.6" {...thin} fill={PAPER} />
    </>
  );
}

function Pentacles() {
  return (
    <>
      <circle cx="24" cy="24" r="18" {...thin} />
      <circle cx="24" cy="24" r="15" fill={RED} />
      <polygon
        points="24,12.5 30.5,32.5 13.5,20.2 34.5,20.2 17.5,32.5"
        fill="none"
        stroke={PAPER}
        stroke-width="1.8"
        stroke-linejoin="round"
      />
    </>
  );
}

/** The wild: an all-seeing eye in a ray halo, pale lines on a black tile. */
function Eye() {
  return (
    <>
      <Rays r1={15} r2={21} n={24} color={PAPER} />
      <path
        d="M8 24C14 15 34 15 40 24 34 33 14 33 8 24Z"
        {...thin}
        stroke={PAPER}
        fill={INK}
      />
      <circle cx="24" cy="24" r="6" fill={RED} />
      <circle cx="24" cy="24" r="2.6" fill={INK} />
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
          <Rays r1={19} r2={23.5} n={16} color={RED} width={1.6} />
        </g>
      )}
      <Glyph />
    </svg>
  );
}
