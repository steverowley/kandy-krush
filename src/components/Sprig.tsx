/** A botanical sprig: a curving stem with outlined leaves. Decorative. */
export function Sprig({ flip = false }: { flip?: boolean }) {
  const leaf = (x: number, y: number, angle: number) => (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path
        d="M0 0C5 -6 15 -6 20 0 15 6 5 6 0 0Z"
        fill="var(--paper)"
        stroke="currentColor"
        stroke-width="1.3"
      />
      <path d="M2 0H16" stroke="currentColor" stroke-width="0.9" />
    </g>
  );
  return (
    <svg
      class={`sprig${flip ? " sprig--flip" : ""}`}
      viewBox="0 0 80 160"
      aria-hidden="true"
    >
      <path
        d="M70 156C50 120 36 80 40 6"
        fill="none"
        stroke="currentColor"
        stroke-width="1.4"
        stroke-linecap="round"
      />
      {leaf(41, 22, -140)}
      {leaf(40, 36, -40)}
      {leaf(42, 58, -150)}
      {leaf(43, 72, -30)}
      {leaf(48, 96, -160)}
      {leaf(51, 108, -20)}
      <circle
        cx="18"
        cy="40"
        r="2.4"
        fill="none"
        stroke="currentColor"
        stroke-width="1.1"
      />
      <circle cx="12" cy="120" r="1.6" fill="currentColor" />
      <circle
        cx="24"
        cy="138"
        r="2.4"
        fill="none"
        stroke="currentColor"
        stroke-width="1.1"
      />
    </svg>
  );
}
