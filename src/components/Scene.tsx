import type { Depth } from "../art/depths";
import "./Scene.css";

/** The room behind a screen: painted scenery, torchlight and the dark. */
export function Scene({
  depth,
  dark = 0,
  flare = false,
  blaze = false,
}: {
  depth: Depth;
  /** How dark the room is, 0 to 0.6. */
  dark?: number;
  /** A big chain: the torches flare. */
  flare?: boolean;
  /** Overdrive: the room burns. */
  blaze?: boolean;
}) {
  return (
    <div
      class={[
        "scene",
        `scene--${depth.id}`,
        flare && "is-flaring",
        blaze && "is-ablaze",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-hidden="true"
    >
      <img class="scene__art" src={depth.art} alt="" />
      <div class="scene__dark" style={{ opacity: dark }} />
      <div class="scene__glow" />
      <div class="scene__flare" />
      {blaze && (
        <div class="scene__embers">
          {Array.from({ length: 14 }, (_, i) => (
            <i
              key={i}
              style={{
                left: `${(i * 37 + 6) % 100}%`,
                animationDelay: `${-((i * 0.43) % 3)}s`,
                animationDuration: `${2.4 + ((i * 7) % 5) * 0.35}s`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
