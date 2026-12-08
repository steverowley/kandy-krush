import { useId } from "preact/hooks";
import { ChalkFilter } from "../components/Ornaments";

const CREAM = "var(--cream)";
const CUT = "var(--night)";
const RED = "var(--red)";
const GREY = "var(--line)";

/** Radiating ticks round a point, from radius r1 to r2, over an arc. */
function rays(
  cx: number,
  cy: number,
  r1: number,
  r2: number,
  from: number,
  to: number,
  n: number,
) {
  return Array.from({ length: n }, (_, i) => {
    const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180;
    const p = (r: number) =>
      `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
    return `M${p(r1)}L${p(r2)}`;
  }).join("");
}

/**
 * The way down: a cream silhouette of an arched doorway with steps into
 * the dark and red eyes watching, set in a diamond frame with chalked
 * rays, crosses and curls. Original art on a 240×240 grid.
 */
export function DungeonEmblem() {
  const chalk = `chalk-${useId()}`;
  return (
    <svg
      class="emblem"
      viewBox="0 0 240 240"
      role="img"
      aria-label="An arched doorway with steps leading down into the dark, where two red eyes watch"
    >
      <defs>
        <ChalkFilter id={chalk} />
      </defs>

      {/* Chalk ornaments */}
      <g
        filter={`url(#${chalk})`}
        fill="none"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path
          d="M120 6L234 120 120 234 6 120Z"
          stroke={GREY}
          stroke-width="1.6"
        />
        <path
          d="M120 22L218 120 120 218 22 120Z"
          stroke={GREY}
          stroke-width="1"
          stroke-dasharray="2 5"
        />
        <g stroke={RED} stroke-width="2">
          {/* Cross-marks above and below */}
          <path d="M108 30H132M120 18V42M111 202H129M120 192V214" />
          {/* Curls left and right */}
          <path d="M44 120C44 104 64 100 68 112 71 121 61 126 57 119M196 120C196 104 176 100 172 112 169 121 179 126 183 119" />
          <path d="M44 120C44 136 64 140 68 128M196 120C196 136 176 140 172 128" />
          {/* Rays round the arch */}
          <path d={rays(120, 106, 54, 66, 200, 340, 9)} />
          {/* Small crosses */}
          <path d="M70 70L78 78M78 70L70 78M162 70L170 78M170 70L162 78" />
        </g>
      </g>

      {/* Doorway silhouette */}
      <path d="M78 178V110A42 42 0 0 1 162 110V178Z" fill={CREAM} />
      <path d="M92 178V112A28 28 0 0 1 148 112V178Z" fill={CUT} />
      <path
        d="M86 102H96M144 102H154M100 74L105 82M140 74L135 82M120 66V76"
        stroke={CUT}
        stroke-width="2.4"
        stroke-linecap="round"
      />
      {/* Steps, shrinking into the dark */}
      <path
        d="M92 178H148V170H92ZM98 166H142V160H98ZM104 156H136V152H104ZM109 148H131V146H109Z"
        fill={CREAM}
      />
      {/* Something watching */}
      <g class="emblem__eyes" fill={RED}>
        <path d="M107 122Q111 118 115 122 111 125 107 122Z" />
        <path d="M125 122Q129 118 133 122 129 125 125 122Z" />
      </g>
      {/* Ground */}
      <path
        d="M62 182H178"
        stroke={CREAM}
        stroke-width="4"
        stroke-linecap="round"
      />
    </svg>
  );
}
