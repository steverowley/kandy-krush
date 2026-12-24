import {
  CLASSES,
  CLASS_IDS,
  SKILLS,
  isUnlocked,
  unlockProgress,
  type ClassId,
  type Progress,
} from "../game/fight";
import { depthFor } from "../art/depths";
import { HERO_ART } from "../art/heroes";
import { Divider } from "../components/Ornaments";
import { Scene } from "../components/Scene";
import "./Descent.css";

const TILE_NAME = {
  sword: "Swords",
  shield: "Shields",
  potion: "Potions",
  coin: "Coins",
} as const;

type Props = {
  progress: Progress;
  onPick: (cls: ClassId) => void;
  onLeave?: () => void;
};

/** Before a run: pick a hero. Locked ones say how to earn them. */
export function ClassSelect({ progress, onPick, onLeave }: Props) {
  return (
    <main class="descent">
      <Scene depth={depthFor()} dark={0.5} />
      <p class="descent__eyebrow">The Descent</p>
      <h1 class="descent__title">Choose your hero</h1>
      <Divider />
      <ul class="loot" role="list">
        {CLASS_IDS.map((id) => {
          const c = CLASSES[id];
          const open = isUnlocked(id, progress);
          const skill = SKILLS[c.skill];
          return (
            <li key={id}>
              <button
                type="button"
                class={`loot__card hero-card${open ? "" : " is-locked"}`}
                disabled={!open}
                onClick={() => onPick(id)}
              >
                <img class="hero-card__art" src={HERO_ART[id]} alt="" />
                <span class="loot__name">
                  {c.name}
                  <span class="loot__tag">
                    {open ? `${TILE_NAME[c.suit]} +50%` : "Locked"}
                  </span>
                </span>
                {open ? (
                  <span class="loot__text">
                    {c.blurb}
                    <span class="hero-card__stats">
                      {c.maxHp} health
                      {c.armour > 0 && ` · ${c.armour} armour each fight`} ·
                      Starts with {skill.name}
                    </span>
                  </span>
                ) : (
                  <span class="loot__text">
                    {c.unlock.kind !== "open" && c.unlock.text}
                    <span class="hero-card__stats">
                      {unlockProgress(id, progress)}
                    </span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {onLeave && (
        <button type="button" class="btn" onClick={onLeave}>
          Back
        </button>
      )}
    </main>
  );
}
