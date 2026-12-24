import title from "../art/img/title.webp";
import { CLASSES } from "../game/fight";
import { loadMeta } from "../game/meta";
import { loadRun } from "../game/run";
import { abandonRun, bestFloor } from "./Descent";
import "./Splash.css";

/** Title screen: the emblem, the name, the ways in. */
export function Splash({
  onDescend,
  onFight,
  onPractice,
  onUpgrades,
  onBoards,
}: {
  onDescend: () => void;
  onFight: () => void;
  onPractice: () => void;
  onUpgrades: () => void;
  onBoards: () => void;
}) {
  const best = bestFloor();
  const { gems } = loadMeta();
  const saved = loadRun();
  const hero = saved?.run.hero.cls ? CLASSES[saved.run.hero.cls].name : "hero";

  const fresh = () => {
    if (
      saved &&
      !confirm(
        `Give up your ${hero}'s run on floor ${saved.run.floor}? Its gems are kept.`,
      )
    )
      return;
    abandonRun();
    onDescend();
  };

  return (
    <main class="splash">
      <div class="splash__scene">
        <img
          class="splash__art"
          src={title}
          alt="An adventurer with a torch at the top of a stair. Beyond a dark doorway, two red eyes watch."
        />
        <span class="splash__torch" aria-hidden="true" />
        <span class="splash__lids" aria-hidden="true" />
      </div>
      <header class="splash__head">
        <h1 class="splash__title">Dungeon Cascade</h1>
        <p class="splash__tagline">A match-three dungeon crawl</p>
      </header>
      <div class="splash__menu">
        {saved ? (
          <button type="button" class="splash__begin" onClick={onDescend}>
            Continue
            <span class="splash__sub">
              {hero} · floor {saved.run.floor}
            </span>
          </button>
        ) : (
          <button type="button" class="splash__begin" onClick={onDescend}>
            Begin the Descent
          </button>
        )}
        <div class="splash__more">
          {saved && (
            <button type="button" class="btn" onClick={fresh}>
              New Descent
            </button>
          )}
          <button type="button" class="btn" onClick={onFight}>
            Quick fight
          </button>
          <button type="button" class="btn" onClick={onPractice}>
            Practise
          </button>
          <button type="button" class="btn" onClick={onUpgrades}>
            Upgrades{gems > 0 && ` · ${gems}`}
          </button>
          <button type="button" class="btn" onClick={onBoards}>
            Leaderboards
          </button>
        </div>
        {best > 0 && <p class="splash__best">Deepest floor reached: {best}</p>}
      </div>
    </main>
  );
}
