import { DungeonEmblem } from "../art/DungeonEmblem";
import { Divider } from "../components/Ornaments";
import "./Splash.css";

/** Title screen: the emblem, the name, the ways in. */
export function Splash({
  onFight,
  onPractice,
}: {
  onFight: () => void;
  onPractice: () => void;
}) {
  return (
    <main class="splash">
      <DungeonEmblem />
      <h1 class="splash__title">Dungeon Cascade</h1>
      <Divider />
      <p class="splash__tagline">A match-three dungeon crawl</p>
      <button type="button" class="splash__begin" onClick={onFight}>
        Fight a monster
      </button>
      <button type="button" class="btn" onClick={onPractice}>
        Practise
      </button>
      <p class="splash__soon">The full Descent opens in the next update</p>
    </main>
  );
}
