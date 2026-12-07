import { useId } from "preact/hooks";
import { Rays } from "./Rays";

const INK = "var(--ink)";
const PAPER = "var(--paper)";
const RED = "var(--accent)";

/**
 * XIII · Death — fine-line engraving with natural proportions: a robed
 * skeleton with an anatomical skull, a segmented hand on the scythe,
 * robe folds picked out in paper-white, hatched hills and a red sun.
 * Original art on a 200×240 grid.
 */
export function DeathArt() {
  const hatch = `hatch-${useId()}`;
  return (
    <svg
      viewBox="0 0 200 240"
      role="img"
      aria-label="A robed skeleton holding a scythe before hills and a rising red sun"
    >
      <defs>
        <pattern
          id={hatch}
          width="3.5"
          height="3.5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <path d="M0 0V3.5" stroke={INK} stroke-width="0.8" />
        </pattern>
      </defs>

      {/* Sky */}
      <path
        d="M34 20A9 9 0 1 0 43 33 7 7 0 1 1 34 20Z"
        fill="none"
        stroke={INK}
        stroke-width="1.1"
      />
      <circle cx="24" cy="58" r="2" fill="none" stroke={INK} stroke-width="1" />
      <circle cx="33" cy="74" r="1.1" fill={INK} />
      <circle
        cx="176"
        cy="84"
        r="2"
        fill="none"
        stroke={INK}
        stroke-width="1"
      />
      <circle cx="184" cy="100" r="1.1" fill={INK} />

      {/* Red sun rising behind the hills */}
      <Rays cx={164} cy={172} r1={16} r2={23} n={28} color={INK} width={0.8} />
      <circle cx="164" cy="172" r="12.5" fill={RED} />
      <rect x="0" y="172" width="200" height="68" fill={PAPER} />
      <path
        d="M0 172L12 162 24 167 40 153 54 165 62 172Z"
        fill={`url(#${hatch})`}
        stroke={INK}
        stroke-width="1.1"
        stroke-linejoin="round"
      />
      <path
        d="M140 172L152 164 160 168 176 156 200 168V172Z"
        fill={`url(#${hatch})`}
        stroke={INK}
        stroke-width="1.1"
        stroke-linejoin="round"
      />
      <path d="M0 172H200" stroke={INK} stroke-width="1.2" />
      <path
        d="M6 184H22M30 184H40M10 196H28M6 210H18M156 184H172M180 184H194M162 196H190M170 210H186"
        stroke={INK}
        stroke-width="0.9"
        stroke-linecap="round"
      />

      {/* Halo behind the head */}
      <Rays cx={95} cy={62} r1={24} r2={38} n={80} color={INK} width={0.7} />

      {/* Robe: hood, shoulders and a long fall to the ground */}
      <path
        d="M95 34C110 34 118 46 119 62 120 76 118 86 124 92 136 100 140 120 142 150 144 182 146 212 148 236H42C44 212 46 182 48 150 50 120 54 100 66 92 72 86 70 76 71 62 72 46 80 34 95 34Z"
        fill={INK}
      />
      {/* Folds, picked out in paper-white */}
      <path
        d="M66 118C62 158 58 198 56 236M82 106C80 150 78 196 77 236M108 108C110 150 112 196 114 236M122 120C126 160 130 200 133 236M77 44C81 39 86 37 92 36"
        stroke={PAPER}
        stroke-width="0.8"
        stroke-linecap="round"
        fill="none"
      />

      {/* Skull */}
      <path
        d="M95 46C104 46 110 53 110 62 110 67 108 70 106 72L105.5 77 102 79V83H88V79L84.5 77 84 72C82 70 80 67 80 62 80 53 86 46 95 46Z"
        fill={PAPER}
        stroke={INK}
        stroke-width="1"
        stroke-linejoin="round"
      />
      <path
        d="M85.5 61C87 58 91 58 93 60 93.5 63 91.5 66 88.5 66 86 66 85 63.5 85.5 61ZM104.5 61C103 58 99 58 97 60 96.5 63 98.5 66 101.5 66 104 66 105 63.5 104.5 61ZM95 67L93 71.5C94 72 94.6 71.6 95 71 95.4 71.6 96 72 97 71.5Z"
        fill={INK}
      />
      <path
        d="M88.5 76H101.5M88.5 80H101.5M90.5 74.5V82M93 74V83M95 74V83M97 74V83M99.5 74.5V82M82.5 66.5L84.5 68M107.5 66.5L105.5 68M83 54L86 52.5M82 57L85.5 55M100 48.5L99 51.5 100.8 53 99.8 55.5"
        stroke={INK}
        stroke-width="0.7"
        stroke-linecap="round"
        fill="none"
      />

      {/* Scythe: outlined handle with grain, collar, blade with bevel hatching */}
      <path
        d="M136.5 30H140.5L134.5 236H130.5Z"
        fill={PAPER}
        stroke={INK}
        stroke-width="1.1"
        stroke-linejoin="round"
      />
      <path
        d="M138.3 44L137.6 70M136.8 100L136 140M135 180L134.4 210"
        stroke={INK}
        stroke-width="0.6"
        stroke-linecap="round"
      />
      <path
        d="M139 33C124 15 92 11 62 21 90 21 116 29 134 49Z"
        fill={PAPER}
        stroke={INK}
        stroke-width="1.2"
        stroke-linejoin="round"
      />
      <path
        d="M128 30L131 26M121 27L124 23M114 25L116.5 21M107 24L109 20M100 23L101.5 19.5M93 22.5L94 19"
        stroke={INK}
        stroke-width="0.7"
        stroke-linecap="round"
      />
      <path d="M134.5 36H142V42H134Z" fill={INK} />

      {/* Forearm bones from the sleeve, and a segmented hand round the handle */}
      <path
        d="M120 134L131 126M121 137.5L131.5 129.5"
        stroke={INK}
        stroke-width="3.2"
        stroke-linecap="round"
      />
      <path
        d="M120 134L131 126M121 137.5L131.5 129.5"
        stroke={PAPER}
        stroke-width="1.6"
        stroke-linecap="round"
      />
      <g stroke-linecap="round">
        <path
          d="M128 121H132.5M134.5 121H139M128 125.5H132.5M134.5 125.5H139.5M128.5 130H132.5M134.5 130H139M129 134.5H132.5M134.5 134.5H138"
          stroke={INK}
          stroke-width="3.4"
        />
        <path
          d="M128 121H132.5M134.5 121H139M128 125.5H132.5M134.5 125.5H139.5M128.5 130H132.5M134.5 130H139M129 134.5H132.5M134.5 134.5H138"
          stroke={PAPER}
          stroke-width="1.6"
        />
      </g>
    </svg>
  );
}
