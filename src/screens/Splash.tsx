import { MoonRow } from "../components/Ornaments";
import { Sprig } from "../components/Sprig";
import { TarotCard } from "../components/TarotCard";
import { DeathArt } from "../art/DeathArt";
import "./Splash.css";

/** Title screen: one card, one button. */
export function Splash({ onBegin }: { onBegin: () => void }) {
  return (
    <main class="splash">
      <MoonRow />
      <h1 class="splash__title">Arcana Cascada</h1>
      <p class="splash__tagline">A fortune-teller's match-three</p>
      <div class="splash__stage">
        <Sprig />
        <TarotCard numeral="XIII" name="Death" ground="var(--paper)">
          <DeathArt />
        </TarotCard>
        <Sprig flip />
      </div>
      <button type="button" class="splash__begin" onClick={onBegin}>
        Begin the reading
      </button>
    </main>
  );
}
