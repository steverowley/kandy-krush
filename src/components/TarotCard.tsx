import type { ComponentChildren } from "preact";
import "./TarotCard.css";

type Props = {
  /** Roman numeral shown at the top, e.g. "XIII". */
  numeral: string;
  name: string;
  /** Flat colour behind the art; any CSS colour. */
  ground: string;
  /** The illustration: an <svg> drawn on a 200×240 grid. */
  children: ComponentChildren;
};

/** A Major Arcana card: ink frame, numeral badge, art panel, name ribbon. */
export function TarotCard({ numeral, name, ground, children }: Props) {
  return (
    <figure class="tarot" style={{ "--card-ground": ground }}>
      <span class="tarot__numeral">{numeral}</span>
      <div class="tarot__art">{children}</div>
      <figcaption class="tarot__name">{name}</figcaption>
    </figure>
  );
}
