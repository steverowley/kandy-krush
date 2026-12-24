import type { RelicId } from "../game/fight";

/** Each relic's own glyph, in the tile icons' line style. */
const GLYPH: Record<RelicId, preact.JSX.Element> = {
  // Storm Rod: a lightning bolt.
  storm: <path d="M13 3 6 13h5l-1 8 7-11h-5l1-7Z" />,
  // Ember Ring: a ring with a flame.
  ember: (
    <>
      <circle cx="12" cy="15" r="5" />
      <path d="M12 10c-2-2-1-4 0-6 1 2 3 3 1 6" />
    </>
  ),
  // Mirror Shard: a cracked diamond.
  mirror: (
    <>
      <path d="M12 3 19 12 12 21 5 12Z" />
      <path d="M9 9l3 3-2 4M12 12l4-1" />
    </>
  ),
  // Gilded Fang: a curved fang.
  fang: <path d="M7 4h10c0 7-2 12-5 16-1-5-3-9-5-16Z M9 7h6" />,
  // Grave Bell: a bell.
  bell: (
    <>
      <path d="M6 17c1-2 1-4 1-7a5 5 0 0 1 10 0c0 3 0 5 1 7Z" />
      <path d="M4 17h16M11 20h2M12 3v2" />
    </>
  ),
  // Echo Stone: a stone with echo rings.
  echo: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10M4 4a11 11 0 0 0 0 16M20 4a11 11 0 0 1 0 16" />
    </>
  ),
};

/** A relic's icon: its glyph in gold on a dark diamond. */
export function RelicIcon({ id, size = 26 }: { id: RelicId; size?: number }) {
  return (
    <svg
      class="relic-icon"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      {GLYPH[id]}
    </svg>
  );
}
