import { useId } from "preact/hooks";

const INK = "var(--ink)";
const SHINE = "var(--shine)";

/** XIII · Death — a friendly hooded reaper. Original art, 200×240 grid. */
export function DeathArt() {
  const dots = `dots-${useId()}`;
  return (
    <svg
      viewBox="0 0 200 240"
      role="img"
      aria-label="A friendly hooded reaper holding a scythe"
    >
      <defs>
        <pattern id={dots} width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2.5" cy="2.5" r="1.1" fill={INK} />
        </pattern>
      </defs>

      {/* Sparkles */}
      <path
        d="M32 44l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM176 176l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"
        fill={INK}
      />

      {/* Scythe: handle, blade, blade shine */}
      <path
        d="M166 34L158 226"
        stroke={INK}
        stroke-width="9"
        stroke-linecap="round"
      />
      <path d="M168 40C148 16 106 10 74 20 104 26 136 38 160 62Z" fill={INK} />
      <path
        d="M150 34C134 28 116 25 100 24"
        stroke={SHINE}
        stroke-width="3"
        stroke-linecap="round"
        fill="none"
      />

      {/* Hood */}
      <path
        d="M92 30C138 30 154 76 154 122L158 208C128 196 56 196 20 210L30 122C30 76 46 30 92 30Z"
        fill={INK}
      />
      <path
        d="M58 54C66 44 76 39 86 37"
        stroke={SHINE}
        stroke-width="3"
        stroke-linecap="round"
        fill="none"
      />

      {/* Skull */}
      <path
        d="M92 66C121 66 136 87 136 112 136 132 126 144 114 148V158Q114 164 108 164H76Q70 164 70 158V148C58 144 48 132 48 112 48 87 63 66 92 66Z"
        fill={SHINE}
      />
      <ellipse cx="62" cy="128" rx="9" ry="6" fill={`url(#${dots})`} />
      <ellipse cx="122" cy="128" rx="9" ry="6" fill={`url(#${dots})`} />
      <ellipse cx="74" cy="108" rx="13" ry="15" fill={INK} />
      <ellipse cx="110" cy="108" rx="13" ry="15" fill={INK} />
      <circle cx="69" cy="102" r="3.5" fill={SHINE} />
      <circle cx="105" cy="102" r="3.5" fill={SHINE} />
      <path d="M92 124L86 134H98Z" fill={INK} />
      <path
        d="M84 148V164M92 148V164M100 148V164"
        stroke={INK}
        stroke-width="3"
        stroke-linecap="round"
      />

      {/* Little bony fingers wrapped round the handle */}
      <path
        d="M148 140H170M148 150H170"
        stroke={INK}
        stroke-width="10"
        stroke-linecap="round"
      />
      <path
        d="M148 140H170M148 150H170"
        stroke={SHINE}
        stroke-width="4.5"
        stroke-linecap="round"
      />

      {/* Ink pooling at the hem */}
      <path
        d="M16 222C34 208 52 226 72 214S110 226 130 212 168 224 186 214V226Q186 236 176 236H26Q16 236 16 226Z"
        fill={INK}
      />
      <circle cx="40" cy="206" r="4" fill={INK} />
      <circle cx="148" cy="204" r="3" fill={INK} />
    </svg>
  );
}
