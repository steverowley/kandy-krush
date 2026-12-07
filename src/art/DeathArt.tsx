import { useId } from "preact/hooks";
import { Rays } from "./Rays";

const INK = "var(--ink)";
const PAPER = "var(--paper)";
const RED = "var(--accent)";

/**
 * XIII · Death — fine-line engraving. A black-robed reaper with a ray
 * halo before hatched hills, the red sun of renewal on the horizon.
 * Original art on a 200×240 grid.
 */
export function DeathArt() {
  const hatch = `hatch-${useId()}`;
  return (
    <svg
      viewBox="0 0 200 240"
      role="img"
      aria-label="A robed reaper with a scythe before hills and a rising red sun"
    >
      <defs>
        <pattern
          id={hatch}
          width="4"
          height="4"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <path d="M0 0V4" stroke={INK} stroke-width="1" />
        </pattern>
      </defs>

      {/* Sky: crescent moon and drifting circles */}
      <path
        d="M30 22A10 10 0 1 0 40 36 8 8 0 1 1 30 22Z"
        fill="none"
        stroke={INK}
        stroke-width="1.4"
      />
      <circle
        cx="22"
        cy="66"
        r="2.4"
        fill="none"
        stroke={INK}
        stroke-width="1.2"
      />
      <circle cx="34" cy="86" r="1.4" fill={INK} />
      <circle
        cx="176"
        cy="96"
        r="2.4"
        fill="none"
        stroke={INK}
        stroke-width="1.2"
      />
      <circle cx="186" cy="114" r="1.4" fill={INK} />

      {/* Rising sun, half hidden by the ground */}
      <Rays cx={168} cy={170} r1={18} r2={26} n={24} color={INK} width={1} />
      <circle cx="168" cy="170" r="14" fill={RED} />
      <rect x="0" y="170" width="200" height="70" fill={PAPER} />

      {/* Hatched hills and the horizon */}
      <path
        d="M0 170L14 158 28 165 46 150 62 166 70 170Z"
        fill={`url(#${hatch})`}
        stroke={INK}
        stroke-width="1.3"
        stroke-linejoin="round"
      />
      <path
        d="M138 170L150 161 162 167 180 154 200 166V170Z"
        fill={`url(#${hatch})`}
        stroke={INK}
        stroke-width="1.3"
        stroke-linejoin="round"
      />
      <path d="M0 170H200" stroke={INK} stroke-width="1.4" />
      <path
        d="M6 184H26M38 184H52M10 198H22M150 184H170M180 184H194M160 198H190M8 214H40M164 214H186"
        stroke={INK}
        stroke-width="1.1"
        stroke-linecap="round"
      />

      {/* Halo */}
      <Rays cx={100} cy={72} r1={38} r2={49} n={64} color={INK} width={0.9} />

      {/* Robe and hood: one solid black mass */}
      <path
        d="M100 30C124 30 138 50 138 76 138 100 133 114 140 150 146 182 149 210 151 236H49C51 210 54 182 60 150 67 114 62 100 62 76 62 50 76 30 100 30Z"
        fill={INK}
      />
      <path
        d="M74 52C79 42 87 37 96 36"
        stroke={PAPER}
        stroke-width="1.2"
        stroke-linecap="round"
        fill="none"
      />

      {/* Skull */}
      <path
        d="M100 50C114 50 123 60 123 74 123 84 118 90 112 92V100Q112 103 109 103H91Q88 103 88 100V92C82 90 77 84 77 74 77 60 86 50 100 50Z"
        fill={PAPER}
        stroke={INK}
        stroke-width="1.5"
      />
      <ellipse cx="91" cy="74" rx="6" ry="7" fill={INK} />
      <ellipse cx="109" cy="74" rx="6" ry="7" fill={INK} />
      <path d="M100 82L97 88H103Z" fill={INK} />
      <path
        d="M89 96H111M93 92V100M97 92V101M101 92V101M105 92V100M83 80L86 83M117 80L114 83"
        stroke={INK}
        stroke-width="1.1"
        stroke-linecap="round"
      />

      {/* Scythe: outlined handle and blade */}
      <path
        d="M148 34H153L146 236H141Z"
        fill={PAPER}
        stroke={INK}
        stroke-width="1.4"
        stroke-linejoin="round"
      />
      <path
        d="M151 38C134 18 100 14 74 24 100 26 128 34 148 54Z"
        fill={PAPER}
        stroke={INK}
        stroke-width="1.6"
        stroke-linejoin="round"
      />
      <path
        d="M138 32C122 25 104 23 90 24"
        stroke={INK}
        stroke-width="1"
        stroke-linecap="round"
        fill="none"
        stroke-dasharray="3 2.5"
      />

      {/* Bony fingers round the handle */}
      <path
        d="M134 122H151M134 128H151M134 134H150"
        stroke={INK}
        stroke-width="5"
        stroke-linecap="round"
      />
      <path
        d="M134 122H151M134 128H151M134 134H150"
        stroke={PAPER}
        stroke-width="2.2"
        stroke-linecap="round"
      />
    </svg>
  );
}
