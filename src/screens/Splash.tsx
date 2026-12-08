import { DungeonEmblem } from "../art/DungeonEmblem";
import { Divider } from "../components/Ornaments";
import "./Splash.css";

/** Title screen: the emblem, the name, one way in. */
export function Splash({ onBegin }: { onBegin: () => void }) {
  return (
    <main class="splash">
      <DungeonEmblem />
      <h1 class="splash__title">Dungeon Cascade</h1>
      <Divider />
      <p class="splash__tagline">A match-three dungeon crawl</p>
      <button type="button" class="splash__begin" onClick={onBegin}>
        Practise
      </button>
      <p class="splash__soon">The Descent opens in the next update</p>
    </main>
  );
}
