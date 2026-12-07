/**
 * Engraved divider rule: fine line, crescent, eight-point star, crescent,
 * fine line, with a small circle at each end. Takes the text colour.
 */
export function Divider() {
  const c = "currentColor";
  return (
    <svg
      class="ornament ornament--divider"
      viewBox="0 0 240 24"
      aria-hidden="true"
    >
      <circle
        cx="4"
        cy="12"
        r="2.2"
        fill="none"
        stroke={c}
        stroke-width="1.1"
      />
      <path d="M8 12H92M148 12H232" stroke={c} stroke-width="1.1" />
      <circle
        cx="236"
        cy="12"
        r="2.2"
        fill="none"
        stroke={c}
        stroke-width="1.1"
      />
      <path d="M104 5A7 7 0 1 0 104 19 9 9 0 0 1 104 5Z" fill={c} />
      <path d="M136 5A7 7 0 1 1 136 19 9 9 0 0 0 136 5Z" fill={c} />
      <path
        d="M120 2L122 10 130 12 122 14 120 22 118 14 110 12 118 10ZM114 6L120 12 126 6M114 18L120 12 126 18"
        fill={c}
        stroke={c}
        stroke-width="0.6"
        stroke-linejoin="round"
      />
    </svg>
  );
}
