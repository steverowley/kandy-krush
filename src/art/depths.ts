import cellars from "./img/cellars.webp";
import crypt from "./img/crypt.webp";
import bones from "./img/bones.webp";

/**
 * The three depths of the dungeon. The scenery changes after each boss,
 * so how far down you are shows without reading the floor number.
 */
export type Depth = {
  id: "cellars" | "crypt" | "bones";
  name: string;
  /** Last floor of this depth: its boss's. */
  until: number;
  art: string;
};

export const DEPTHS: readonly Depth[] = [
  { id: "cellars", name: "The Cellars", until: 10, art: cellars },
  { id: "crypt", name: "The Flooded Crypts", until: 20, art: crypt },
  { id: "bones", name: "The Bone Halls", until: 30, art: bones },
];

export const depthFor = (floor = 1): Depth =>
  DEPTHS.find((d) => floor <= d.until) ?? DEPTHS[DEPTHS.length - 1]!;

/**
 * How dark the room is, 0 (torch blazing) to 0.6. It creeps up on the way
 * to each boss and jumps as the hero's health runs out. Only the scenery
 * dims: the board and the bars stay at full strength.
 */
export function darkness(floor = 1, health = 1): number {
  const { until } = depthFor(floor);
  const down = Math.min(1, Math.max(0, (floor - (until - 9)) / 9));
  const hurt = 1 - Math.min(1, Math.max(0, health));
  return Number((down * 0.2 + hurt * 0.4).toFixed(3));
}
