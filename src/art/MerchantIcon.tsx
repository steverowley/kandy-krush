/**
 * The merchant: a hooded figure holding up a lantern, a cream silhouette
 * in a diamond with coin-orange chalk marks (orange means gold, not
 * danger). 80×80 grid, like the monsters.
 */
const CREAM = "var(--cream)";
const CUT = "var(--night)";
const GOLD = "var(--coin)";

export function MerchantIcon() {
  return (
    <svg
      class="merchant-icon"
      viewBox="0 0 80 80"
      role="img"
      aria-label="The merchant"
    >
      <g fill="none" stroke-linecap="round">
        <path
          d="M40 2L78 40 40 78 2 40Z"
          stroke="var(--line)"
          stroke-width="1.4"
        />
        <path
          d="M40 7V12M40 68V73M7 40H12M68 40H73M10 10L15 15M15 10L10 15M65 65L70 70M70 65L65 70M70 10L65 15M10 70L15 65"
          stroke={GOLD}
          stroke-width="1.6"
        />
      </g>
      {/* Robe and pointed hood */}
      <path
        d="M40 15C33 20 30 27 30 34 30 37 31 39 32 41 27 48 25 57 24 66H56C55 57 53 48 48 41 49 39 50 37 50 34 50 27 47 20 40 15Z"
        fill={CREAM}
      />
      {/* The dark of the hood, with two gold eyes */}
      <path
        d="M34 34C34 29 36.5 26 40 26 43.5 26 46 29 46 34 46 37 43 39 40 39 37 39 34 37 34 34Z"
        fill={CUT}
      />
      <circle cx="37.6" cy="33.5" r="1.3" fill={GOLD} />
      <circle cx="42.4" cy="33.5" r="1.3" fill={GOLD} />
      {/* A coin purse at the belt */}
      <path d="M36 52H44" stroke={CUT} stroke-width="1.6" />
      <circle cx="44" cy="56" r="3" fill={CUT} />
      {/* Raised arm, lantern hanging from the hand */}
      <path
        d="M49 44 57 36"
        stroke={CREAM}
        stroke-width="4"
        stroke-linecap="round"
      />
      <path d="M57 36V40" stroke={CREAM} stroke-width="1.4" />
      <path d="M54 40H60L59 49H55Z" fill={CREAM} />
      <path d="M55.8 42H58.2L57.8 47H56.2Z" fill={GOLD} />
    </svg>
  );
}
