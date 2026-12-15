import { DungeonEmblem } from "../art/DungeonEmblem";
import { Divider } from "../components/Ornaments";
import { loadMeta } from "../game/meta";
import { bestFloor } from "./Descent";
import "./Splash.css";

/** Title screen: the emblem, the name, the ways in. */
export function Splash({
  onDescend,
  onFight,
  onPractice,
  onUpgrades,
}: {
  onDescend: () => void;
  onFight: () => void;
  onPractice: () => void;
  onUpgrades: () => void;
}) {
  const best = bestFloor();
  const { gems } = loadMeta();
  return (
    <main class="splash">
      <DungeonEmblem />
      <h1 class="splash__title">Dungeon Cascade</h1>
      <Divider />
      <p class="splash__tagline">A match-three dungeon crawl</p>
      <button type="button" class="splash__begin" onClick={onDescend}>
        Begin the Descent
      </button>
      <div class="splash__more">
        <button type="button" class="btn" onClick={onFight}>
          Quick fight
        </button>
        <button type="button" class="btn" onClick={onPractice}>
          Practise
        </button>
        <button type="button" class="btn" onClick={onUpgrades}>
          Upgrades{gems > 0 && ` · ${gems}`}
        </button>
      </div>
      {best > 0 && <p class="splash__best">Deepest floor reached: {best}</p>}
    </main>
  );
}
