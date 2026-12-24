import type { MonsterKind } from "../game/fight";
import rat from "./img/rat.webp";
import bat from "./img/bat.webp";
import slime from "./img/slime.webp";
import skeleton from "./img/skeleton.webp";
import ratking from "./img/ratking.webp";
import ooze from "./img/ooze.webp";
import bonelord from "./img/bonelord.webp";

const ART: Record<MonsterKind["id"], string> = { rat, bat, slime, skeleton };

/** Each boss has a figure of its own, not a crowned copy of its kind. */
const BOSS_ART: Record<MonsterKind["id"], string> = {
  rat: ratking,
  bat,
  slime: ooze,
  skeleton: bonelord,
};

export const monsterArt = (kind: MonsterKind): string =>
  (kind.boss ? BOSS_ART : ART)[kind.id];

export type Mood = "idle" | "looming" | "striking" | "hurt" | "slain";

/** The monster, standing in the room. Its mood drives how it moves. */
export function Monster({ kind, mood }: { kind: MonsterKind; mood: Mood }) {
  return (
    <div
      class={[
        "monster",
        `monster--${kind.id}`,
        `is-${mood}`,
        kind.boss && "monster--boss",
        kind.elite && "monster--elite",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <img
        class="monster__art"
        src={monsterArt(kind)}
        alt={kind.name}
        draggable={false}
      />
    </div>
  );
}
