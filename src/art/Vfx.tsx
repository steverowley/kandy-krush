import type { Clip, VfxKind } from "./clips";

const star = (n: number, r1: number, r2: number, turn = 0) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (i * Math.PI) / n + turn;
    const r = i % 2 ? r2 : r1 * (i % 4 ? 0.82 : 1);
    return `${i ? "L" : "M"}${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
  }).join("") + "Z";

const BURST = star(9, 46, 22, 0.2);
const BURST_IN = star(9, 32, 15, 0.45);

const Burst = () => (
  <g class="vfx__pop">
    <path class="vfx__hot" d={BURST} />
    <path class="vfx__pale" d={BURST_IN} />
  </g>
);

const fangs = (y: number, dir: 1 | -1) =>
  [8, 24, 40, 56, 72]
    .map((x) => `M${x} ${y}L${x + 10} ${y + 26 * dir} ${x + 20} ${y}Z`)
    .join("");

/** Flat, chunky marks in the characters' own ink, cream and red. */
const MARKS: Record<VfxKind, () => preact.JSX.Element> = {
  // Your blow: two fat crescents.
  slash: () => (
    <g class="vfx__cut">
      <path class="vfx__pale" d="M8 74Q52 58 94 14 70 70 8 74Z" />
      <path class="vfx__hot" d="M24 90Q62 74 90 42 74 86 24 90Z" />
    </g>
  ),
  smash: Burst,
  // A gout of candle flame.
  burn: () => (
    <g class="vfx__pop">
      <path
        class="vfx__hot"
        d="M50 4C72 28 90 44 84 68 79 90 62 97 50 97 34 97 19 88 16 68 13 50 26 44 30 26 38 32 42 38 43 44 50 34 52 20 50 4Z"
      />
      <path
        class="vfx__pale"
        d="M51 44C62 58 68 66 64 78 61 87 55 90 50 90 42 90 35 85 34 76 33 66 41 64 42 56 48 60 51 54 51 44Z"
      />
    </g>
  ),
  bite: () => (
    <>
      <g class="vfx__jaw vfx__jaw--top">
        <path class="vfx__pale" d={fangs(16, 1)} />
      </g>
      <g class="vfx__jaw vfx__jaw--bottom">
        <path class="vfx__pale" d={fangs(84, -1)} />
      </g>
    </>
  ),
  sweep: () => (
    <g class="vfx__cut vfx__cut--claws">
      <path class="vfx__hot" d="M6 30Q50 24 92 52 48 42 6 30Z" />
      <path class="vfx__pale" d="M4 50Q48 44 94 72 46 64 4 50Z" />
      <path class="vfx__hot" d="M10 70Q48 66 84 90 46 84 10 70Z" />
    </g>
  ),
  screech: () => (
    <g fill="none">
      {[0, 1, 2].map((i) => (
        <circle
          key={i}
          class="vfx__ring"
          cx="50"
          cy="50"
          r="22"
          style={{ animationDelay: `calc(var(--beat) + ${i * 80}ms)` }}
        />
      ))}
    </g>
  ),
  // A chalk circle, drawn as the curse is spoken.
  hex: () => (
    <g class="vfx__hex">
      <circle cx="50" cy="50" r="42" />
      <circle cx="50" cy="50" r="34" />
      <path d="M50 16 79 67H21ZM50 84 21 33H79Z" />
      <circle cx="50" cy="50" r="6" />
    </g>
  ),
  rage: () => (
    <>
      <Burst />
      <path
        class="vfx__hot vfx__vein"
        d="M76 6 82 16 94 12 88 22 98 30 86 30 82 42 77 31 65 34 73 24 66 14 77 17Z"
      />
    </>
  ),
  heal: () => (
    <>
      {[
        [22, 0],
        [48, 120],
        [72, 60],
        [36, 200],
        [62, 240],
      ].map(([x, delay]) => (
        <path
          key={x}
          class="vfx__plus"
          d={`M${x} 60h6v-6h6v6h6v6h-6v6h-6v-6h-6Z`}
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </>
  ),
  ward: () => (
    <g class="vfx__ward">
      <path d="M50 4 94 50 50 96 6 50Z" />
      <path d="M50 14 84 50 50 86 16 50Z" />
      <path d="M50 4V14M94 50H84M50 96V86M6 50H16" />
    </g>
  ),
  split: () => (
    <path
      class="vfx__pale vfx__crack"
      d="M52 0 44 26 54 38 43 60 53 72 47 100 58 72 49 60 61 38 51 26Z"
    />
  ),
};

/** Drawn over the monster while a clip plays, timed to its blow. */
export function Vfx({ kind, clip }: { kind: VfxKind; clip: Clip }) {
  const Mark = MARKS[kind];
  const beat = kind === "hex" ? 0 : clip.impact;
  return (
    <>
      <div
        class={`vfx vfx--${kind}`}
        style={{ "--beat": `${beat}ms` }}
        aria-hidden="true"
      >
        <i class="vfx__bloom" />
        <svg viewBox="0 0 100 100">
          <Mark />
        </svg>
      </div>
      {clip.second && (
        <div
          class={`vfx vfx--${kind} vfx--second`}
          style={{ "--beat": `${clip.second}ms` }}
          aria-hidden="true"
        >
          <i class="vfx__bloom" />
          <svg viewBox="0 0 100 100">
            <Mark />
          </svg>
        </div>
      )}
    </>
  );
}
