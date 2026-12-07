import { useId } from "preact/hooks";
import { Rays } from "./Rays";

const INK = "var(--ink)";
const PAPER = "var(--paper)";
const RED = "var(--accent)";

/* The scythe's handle runs from the bottom edge up to the blade. */
const BASE = [44, 290] as const;
const TOP = [168, 50] as const;
const LEN = Math.hypot(TOP[0] - BASE[0], TOP[1] - BASE[1]);
/** Unit vector along the handle, and its perpendicular. */
const U = [(TOP[0] - BASE[0]) / LEN, (TOP[1] - BASE[1]) / LEN] as const;
const N = [-U[1], U[0]] as const;

const at = (t: number, off = 0) =>
  [BASE[0] + U[0] * t + N[0] * off, BASE[1] + U[1] * t + N[1] * off] as const;
const pt = ([x, y]: readonly [number, number]) =>
  `${x.toFixed(1)} ${y.toFixed(1)}`;

/** Four bony fingers wrapped round the handle, as two phalanges each. */
function fingerPath(): string {
  const segs: string[] = [];
  for (const t of [84, 90.5, 97, 103.5]) {
    segs.push(`M${pt(at(t, -8.5))}L${pt(at(t, -1.6))}`);
    segs.push(`M${pt(at(t, 1.6))}L${pt(at(t, 7.5))}`);
  }
  return segs.join("");
}

/**
 * XIII · Death, as tattoo-flash engraving: a hooded skull filling the
 * card, the robe running off the bottom edge, a scythe slashing across
 * the figure, a full-width horizon behind. Bold even outlines, solid
 * black masses, one red accent. Original art on a 200×290 grid.
 */
export function DeathArt() {
  const hatch = `hatch-${useId()}`;
  const handle = `M${pt(at(0, -2.8))}L${pt(at(LEN, -2.8))}L${pt(at(LEN, 2.8))}L${pt(at(0, 2.8))}Z`;
  const grain = [
    [10, 50],
    [130, 170],
    [200, 240],
  ]
    .map(([a, b]) => `M${pt(at(a!, 0.6))}L${pt(at(b!, 0.6))}`)
    .join("");
  const fingers = fingerPath();
  return (
    <svg
      viewBox="0 -24 200 290"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label="A hooded skeleton with a scythe before a red sun setting over the hills"
    >
      <defs>
        <pattern
          id={hatch}
          width="3.6"
          height="3.6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <path d="M0 0V3.6" stroke={INK} stroke-width="1" />
        </pattern>
      </defs>

      {/* Sky */}
      <path
        d="M26 66A10 10 0 1 0 36 80 8 8 0 1 1 26 66Z"
        fill="none"
        stroke={INK}
        stroke-width="1.6"
        stroke-linejoin="round"
      />
      <circle
        cx="20"
        cy="112"
        r="2.4"
        fill="none"
        stroke={INK}
        stroke-width="1.4"
      />
      <circle cx="30" cy="130" r="1.5" fill={INK} />
      <circle
        cx="182"
        cy="120"
        r="2.4"
        fill="none"
        stroke={INK}
        stroke-width="1.4"
      />
      <circle cx="174" cy="140" r="1.5" fill={INK} />

      {/* Red sun sinking behind the right-hand hills */}
      <Rays cx={178} cy={200} r1={16} r2={24} n={30} color={INK} width={1} />
      <circle cx="178" cy="200" r="12.5" fill={RED} />
      <rect x="0" y="200" width="200" height="90" fill={PAPER} />
      <path
        d="M0 200V186L12 179 22 186 36 172 46 185 54 200Z"
        fill={`url(#${hatch})`}
        stroke={INK}
        stroke-width="1.6"
        stroke-linejoin="round"
      />
      <path
        d="M146 200L158 184 168 190 184 176 200 188V200Z"
        fill={`url(#${hatch})`}
        stroke={INK}
        stroke-width="1.6"
        stroke-linejoin="round"
      />
      <path d="M0 200H200" stroke={INK} stroke-width="1.8" />
      <path
        d="M4 214H22M4 228H14M8 244H26M4 262H18M178 214H196M186 228H196M174 244H192M182 262H196"
        stroke={INK}
        stroke-width="1.4"
        stroke-linecap="round"
      />

      {/* Halo */}
      <Rays cx={100} cy={106} r1={56} r2={70} n={110} color={INK} width={0.9} />

      {/* Hooded robe, running off the bottom edge */}
      <path
        d="M100 44C126 44 145 66 148 104 150 130 151 148 156 162 164 178 168 200 170 230L172 290H28L30 230C32 200 36 178 44 162 49 148 50 130 52 104 55 66 74 44 100 44Z"
        fill={INK}
      />
      <path
        d="M54 196C51 236 50 262 49 290M80 184C78 222 77 258 77 290M122 184C124 222 125 258 125 290M148 196C150 236 151 262 152 290M70 58C62 70 57 86 55 104"
        stroke={PAPER}
        stroke-width="1"
        stroke-linecap="round"
        fill="none"
      />
      {/* Red lining round the hood's opening */}
      <path
        d="M62 172C56 116 70 64 100 56 130 64 144 116 138 172"
        fill="none"
        stroke={RED}
        stroke-width="4"
        stroke-linecap="round"
      />

      {/* Skull: jaw first, then cranium and face over it */}
      <g stroke={INK} stroke-linejoin="round" stroke-linecap="round">
        <path
          d="M74 124C74 138 80 154 100 156 120 154 126 138 126 124L121 128 119 136H81L79 128Z"
          fill={PAPER}
          stroke-width="1.8"
        />
        <path
          d="M100 70C119 70 132 84 132 102 132 111 129 117 127 121L127 129C125 133 121 135 117 136L115 140H85L83 136C79 135 75 133 73 129L73 121C71 117 68 111 68 102 68 84 81 70 100 70Z"
          fill={PAPER}
          stroke-width="1.8"
        />
        <path
          d="M86 133H114V140H86ZM87 140H113V146.5H87Z"
          fill={PAPER}
          stroke-width="1.4"
        />
        <path
          d="M89.5 133V146.5M93 133V146.5M96.5 133V146.5M100 133V146.5M103.5 133V146.5M107 133V146.5M110.5 133V146.5"
          fill="none"
          stroke-width="1.1"
        />
        {/* Sockets and nasal cavity */}
        <path
          d="M80 104C82 98 90 97 95 101 96 107 93 113 87 113 82 113 79 109 80 104ZM120 104C118 98 110 97 105 101 104 107 107 113 113 113 118 113 121 109 120 104ZM100 114L96 124C97.5 125.5 99 125 100 123.5 101 125 102.5 125.5 104 124Z"
          fill={INK}
          stroke="none"
        />
        {/* Brow ridge, cheekbones, temple shading, suture and crack */}
        <path
          d="M77 98C83 93 91 93 97 97M123 98C117 93 109 93 103 97M73 121C78 120 82 121 86 125M127 121C122 120 118 121 114 125M76 114L80 117.5M75 118L79 121.5M71 90L76 87M70 95L75 92M69 100L74 97M86 76C92 80 97 77 100 81M110 72L107.5 78 110.5 82 108 88"
          fill="none"
          stroke-width="1.1"
        />
      </g>

      {/* Scythe: handle, collar, and the blade over the halo */}
      <path
        d={handle}
        fill={PAPER}
        stroke={INK}
        stroke-width="1.6"
        stroke-linejoin="round"
      />
      <path d={grain} stroke={INK} stroke-width="0.8" stroke-linecap="round" />
      <path
        d="M170 48C150 20 104 12 48 32 98 28 134 40 158 70Z"
        fill={PAPER}
        stroke={INK}
        stroke-width="1.8"
        stroke-linejoin="round"
      />
      <path
        d="M160 47C144 27 106 20 62 30"
        fill="none"
        stroke={INK}
        stroke-width="1.1"
        stroke-linecap="round"
      />
      <path
        d={`M${pt(at(LEN - 22, -4))}L${pt(at(LEN - 12, -4))}L${pt(at(LEN - 12, 4))}L${pt(at(LEN - 22, 4))}Z`}
        fill={INK}
      />

      {/* Sleeve from the robe, short forearm bones, the hand round the handle */}
      <path
        d="M158 256C142 240 126 226 111 214L104 225C118 234 134 248 148 264Z"
        fill={INK}
        stroke={PAPER}
        stroke-width="1.2"
        stroke-linejoin="round"
      />
      <g stroke-linecap="round" fill="none">
        <path
          d="M95 205L109 215M92 211L106 222"
          stroke={INK}
          stroke-width="5.2"
        />
        <path
          d="M95 205L109 215M92 211L106 222"
          stroke={PAPER}
          stroke-width="2.6"
        />
        <path d={fingers} stroke={INK} stroke-width="5.4" />
        <path d={fingers} stroke={PAPER} stroke-width="2.8" />
      </g>
    </svg>
  );
}
