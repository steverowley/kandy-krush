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

      {/* Skull: angular sockets, cheekbones, nasal cavity, two rows of teeth */}
      <path
        d="M100 47C115 47 125 58 125 73 125 81 122 86 118 89L117 96 112 99V106H88V99L83 96 82 89C78 86 75 81 75 73 75 58 85 47 100 47Z"
        fill={PAPER}
        stroke={INK}
        stroke-width="1.5"
        stroke-linejoin="round"
      />
      <path
        d="M83 72C85 67 92 66 96 69 97 74 94 79 89 79 85 79 82 76 83 72ZM117 72C115 67 108 66 104 69 103 74 106 79 111 79 115 79 118 76 117 72Z"
        fill={INK}
      />
      <path
        d="M100 81L96 89C98 90 99 89.5 100 88.5 101 89.5 102 90 104 89Z"
        fill={INK}
      />
      <path
        d="M88 96H112M88 101.5H112M92 93V99M96 92.5V105M100 92.5V105M104 92.5V105M108 93V99M92 101.5V105M108 101.5V105"
        stroke={INK}
        stroke-width="1"
        stroke-linecap="round"
        fill="none"
      />
      {/* Temple hatching and a hairline crack */}
      <path
        d="M80 60L85 57M79 64L85 60.5M79 68L84.5 65M109 50L107 55 110 58 108 63"
        stroke={INK}
        stroke-width="0.8"
        stroke-linecap="round"
        fill="none"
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
