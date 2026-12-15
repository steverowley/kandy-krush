import { useState } from "preact/hooks";
import {
  UPGRADES,
  buyUpgrade,
  levelOf,
  loadMeta,
  nextCost,
  saveMeta,
  type Meta,
} from "../game/meta";
import { sound } from "../audio/sound";
import { Divider } from "../components/Ornaments";
import { TileIcon } from "../game/view/TileIcon";
import type { Suit } from "../game/engine";
import "./Descent.css";

/** Which tile each upgrade is drawn with. */
const ICON: Record<keyof typeof UPGRADES, Suit> = {
  vitality: "potion",
  purse: "coin",
  scholar: "shield",
  edge: "sword",
};

type Props = {
  onDescend: () => void;
  onBack: () => void;
};

/** Spend gems on permanent upgrades that every later run starts with. */
export function Upgrades({ onDescend, onBack }: Props) {
  const [meta, setMeta] = useState<Meta>(loadMeta);

  const upgrade = (id: keyof typeof UPGRADES) => {
    const next = buyUpgrade(meta, id);
    if (next === meta) return;
    saveMeta(next);
    setMeta(next);
    sound.buy();
  };

  return (
    <main class="descent">
      <p class="descent__eyebrow">Between runs</p>
      <h1 class="descent__title">Upgrades</h1>
      <Divider />
      <p class="upgrades__gems">
        <TileIcon suit="coin" kind="wild" />
        <span data-testid="gems">{meta.gems}</span> gems
      </p>
      <p class="descent__hero">
        Earned on every run: 1 per floor cleared, 5 per boss.
      </p>
      <ul class="loot" role="list">
        {Object.values(UPGRADES).map((u) => {
          const level = levelOf(meta, u.id);
          const cost = nextCost(meta, u.id);
          return (
            <li key={u.id}>
              <button
                type="button"
                class="loot__card"
                disabled={cost === null || meta.gems < cost}
                onClick={() => upgrade(u.id)}
              >
                <TileIcon suit={ICON[u.id]} />
                <span class="loot__name">
                  {u.name}
                  <span class="loot__tag">
                    {level} / {u.costs.length}
                  </span>
                  <span class="upgrades__cost">
                    {cost === null ? "Maxed" : `${cost} gems`}
                  </span>
                </span>
                <span class="loot__text">{u.text}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div class="descent__actions">
        <button type="button" class="btn btn--primary" onClick={onDescend}>
          Begin the Descent
        </button>
        <button type="button" class="btn" onClick={onBack}>
          Back
        </button>
      </div>
    </main>
  );
}
