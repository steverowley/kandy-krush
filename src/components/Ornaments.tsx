/**
 * Divider rule: a thin red line with bar ticks and rings, and a small
 * diamond at its heart.
 */
export function Divider() {
  const c = "var(--red)";
  return (
    <svg
      class="ornament ornament--divider"
      viewBox="0 0 240 24"
      aria-hidden="true"
    >
      <g fill="none" stroke={c} stroke-width="1.6" stroke-linecap="round">
        <path d="M6 12H100M140 12H234M28 7V17M212 7V17" />
        <circle cx="86" cy="12" r="3.4" fill="var(--night)" />
        <circle cx="154" cy="12" r="3.4" fill="var(--night)" />
        <path d="M120 3L130 12 120 21 110 12Z" fill="var(--night)" />
      </g>
      <circle cx="120" cy="12" r="2.6" fill={c} />
    </svg>
  );
}

/** Rough chalk edges for ornaments: a slight wobble from fractal noise. */
export function ChalkFilter({ id }: { id: string }) {
  return (
    <filter id={id}>
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.8"
        numOctaves="2"
        seed="3"
        result="noise"
      />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" />
    </filter>
  );
}
