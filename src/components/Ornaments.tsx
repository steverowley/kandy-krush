/** Decorative ink ornaments that frame screens. Purely visual. */

// Ornaments take the surrounding text colour, so they work on any ground.
const INK = "currentColor";

/** A row of moon phases with a little crown in the middle. */
export function MoonRow() {
  const moon = (cx: number, phase: "left" | "right" | "waxing" | "waning") => {
    const r = 11;
    const half =
      phase === "left"
        ? `M${cx} ${20 - r}A${r} ${r} 0 0 0 ${cx} ${20 + r}Z`
        : phase === "right"
          ? `M${cx} ${20 - r}A${r} ${r} 0 0 1 ${cx} ${20 + r}Z`
          : phase === "waxing"
            ? `M${cx} ${20 - r}A${r} ${r} 0 0 1 ${cx} ${20 + r}A${r * 0.2} ${r} 0 0 0 ${cx} ${20 - r}Z`
            : `M${cx} ${20 - r}A${r} ${r} 0 0 0 ${cx} ${20 + r}A${r * 0.2} ${r} 0 0 1 ${cx} ${20 - r}Z`;
    return (
      <g key={`${cx}`}>
        <circle
          cx={cx}
          cy={20}
          r={r}
          fill="none"
          stroke={INK}
          stroke-width="2.5"
        />
        <path d={half} fill={INK} />
      </g>
    );
  };
  return (
    <svg
      class="ornament ornament--moons"
      viewBox="0 0 240 40"
      aria-hidden="true"
    >
      {moon(20, "left")}
      {moon(58, "waxing")}
      <path d="M106 28L102 13L112 20L120 9L128 20L138 13L134 28Z" fill={INK} />
      <path
        d="M100 7l-4-3M140 7l4-3M120 3V0"
        stroke={INK}
        stroke-width="2"
        stroke-linecap="round"
      />
      {moon(182, "waning")}
      {moon(220, "right")}
    </svg>
  );
}

/** Three ink drips: outline, filled, outline. */
export function DripRow() {
  const drip = (x: number, filled: boolean) => (
    <path
      key={x}
      d={`M${x} 2C${x + 6} 11 ${x + 7} 15 ${x} 20C${x - 7} 15 ${x - 6} 11 ${x} 2Z`}
      fill={filled ? INK : "none"}
      stroke={INK}
      stroke-width="2.2"
      stroke-linejoin="round"
    />
  );
  return (
    <svg
      class="ornament ornament--drips"
      viewBox="0 0 70 22"
      aria-hidden="true"
    >
      {drip(12, false)}
      {drip(35, true)}
      {drip(58, false)}
    </svg>
  );
}
