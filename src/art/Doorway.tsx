import art from "./img/title.webp";

/**
 * The way down, and what waits in it. The arch is a picture; the eyes are
 * drawn here, so each one can really shut: it squashes to a slit and
 * springs open, and the pair glances about in between.
 */
export function Doorway() {
  return (
    <div class="doorway">
      <img
        class="doorway__art"
        src={art}
        alt="A small adventurer in a red cloak holds a torch up to a dark doorway, where two red eyes watch"
      />
      <svg class="doorway__eyes" viewBox="0 0 120 60" aria-hidden="true">
        <g class="doorway__gaze">
          <Eye x={34} />
          <Eye x={86} flip />
        </g>
      </svg>
    </div>
  );
}

function Eye({ x, flip = false }: { x: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} 32)`}>
      <g class="doorway__eye">
        <circle r="17" fill="var(--red)" />
        <g class="doorway__glint">
          <circle cx="4" cy="-3" r="5" fill="var(--cream)" />
        </g>
        {/* The grumpy brow: a slab of the dark, cutting across the top. */}
        <path
          d="M-24-26H24V1L-24-15Z"
          transform={flip ? "scale(-1 1)" : undefined}
          fill="#100f0f"
        />
      </g>
    </g>
  );
}
