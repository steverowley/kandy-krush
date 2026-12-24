import { useEffect, useState } from "preact/hooks";
import type { Suit } from "../game/engine";
import {
  FLOORS,
  LEVEL_HP,
  WARES,
  buy,
  buysPerVisit,
  chooseLoot,
  chooseRelic,
  chooseSkill,
  clearRun,
  endFight,
  floorSeed,
  isBossFloor,
  isShopFloor,
  leaveShop,
  loadRun,
  monsterForFloor,
  newRun,
  runGems,
  saveRun,
  shopClosed,
  type LootId,
  type RunState,
} from "../game/run";
import {
  CLASSES,
  RELICS,
  SKILLS,
  newlyUnlocked,
  type ClassId,
  type FightState,
  type Progress,
} from "../game/fight";
import { loadMeta, saveMeta } from "../game/meta";
import { keepPending, postRun, toPosted, whoAmI } from "../online/online";
import { sound } from "../audio/sound";
import { monsterArt } from "../art/Monster";
import { darkness, depthFor } from "../art/depths";
import merchant from "../art/img/merchant.webp";
import { Scene } from "../components/Scene";
import { Divider } from "../components/Ornaments";
import { TileIcon } from "../game/view/TileIcon";
import { ClassSelect } from "./ClassSelect";
import { Fight } from "./Fight";
import { RelicIcon } from "../art/RelicIcon";
import "./Descent.css";

const randomSeed = () => Math.floor(Math.random() * 2 ** 32);

const ROMAN = ["", "I", "II", "III"] as const;

const BEST_KEY = "dungeon:best-floor";

/** The deepest floor reached on this device (won or lost), or 0. */
export function bestFloor(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function recordFloor(floor: number) {
  try {
    if (floor > bestFloor()) localStorage.setItem(BEST_KEY, String(floor));
  } catch {
    // Storage can be off (private browsing); the record just isn't kept.
  }
}

/** Which tile each reward is drawn with. */
const LOOT_ICON: Record<LootId, Suit> = {
  draught: "potion",
  heart: "potion",
  whetstone: "sword",
  bulwark: "shield",
  herbs: "potion",
};

type Props = {
  /** Fixed seed for tests; random otherwise. */
  seed?: number;
  /** A run already under way, for tests. */
  start?: RunState;
  /** Pause between cascade frames, passed to each fight. */
  stepMs?: number;
  onLeave?: () => void;
  /** Open the upgrades screen. */
  onUpgrades?: () => void;
  /** Open sign-in, to post the run; runs aren't posted without it. */
  onAccount?: () => void;
  /** Open the leaderboards. */
  onBoards?: () => void;
};

type Posting = "checking" | "posted" | "signed-out" | "no-name" | "failed";

/**
 * Posts a finished run to the leaderboards if the player is signed in.
 * If not, the run is kept so it can be posted after signing in.
 */
function PostRun({
  run,
  onAccount,
  onBoards,
}: {
  run: RunState;
  onAccount: () => void;
  onBoards?: () => void;
}) {
  const [state, setState] = useState<Posting>("checking");
  useEffect(() => {
    const posted = toPosted(run);
    if (!posted) return;
    let live = true;
    (async () => {
      try {
        const me = await whoAmI();
        if (!me?.name) {
          keepPending(posted);
          if (live) setState(me ? "no-name" : "signed-out");
          return;
        }
        await postRun(posted);
        if (live) setState("posted");
      } catch {
        keepPending(posted);
        if (live) setState("failed");
      }
    })();
    return () => {
      live = false;
    };
  }, [run]);

  if (state === "checking") return null;
  if (state === "posted")
    return (
      <p class="descent__posted" role="status">
        Posted to the leaderboards.{" "}
        <button type="button" class="link" onClick={onBoards ?? onAccount}>
          See them
        </button>
      </p>
    );
  return (
    <p class="descent__posted">
      {state === "failed"
        ? "Couldn't post this run. "
        : state === "no-name"
          ? "Pick a name to post this run. "
          : "Sign in to put this run on the leaderboards. "}
      <button type="button" class="link" onClick={onAccount}>
        {state === "failed"
          ? "Try again"
          : state === "no-name"
            ? "Pick a name"
            : "Sign in"}
      </button>
    </p>
  );
}

/** What class unlocks are measured against, on this device. */
export function progress(): Progress {
  return { best: bestFloor(), damage: loadMeta().damage ?? 0 };
}

/** What banking a finished run gave: the gem total and any new classes. */
export type Banked = { gems: number; unlocked: ClassId[] };

/**
 * Bank a finished run on this device: its gems and its damage (which,
 * with the deepest floor, unlocks classes).
 */
export function bank(run: RunState, before: Progress): Banked {
  const meta = loadMeta();
  const gems = meta.gems + runGems(run);
  saveMeta({ ...meta, gems, damage: (meta.damage ?? 0) + run.damage });
  return { gems, unlocked: newlyUnlocked(before, progress()) };
}

/**
 * Give up the saved run, if any, to start a new one. It counts as a run
 * that fell on its floor: its gems and damage are banked.
 */
export function abandonRun(): void {
  const saved = loadRun();
  if (saved) bank({ ...saved.run, stage: "lost", loot: [] }, progress());
  clearRun();
}

/** The Descent: 30 floors, one hero, a skill per level and a reward per floor. */
export function Descent({
  seed,
  start,
  stepMs,
  onLeave,
  onUpgrades,
  onAccount,
  onBoards,
}: Props) {
  // A run saved on this device is picked up where it was left.
  const [saved] = useState(() => (start ? null : loadRun()));
  // No run until a class is chosen.
  const [run, setRun] = useState<RunState | null>(start ?? saved?.run ?? null);
  // The fight under way when the run was saved; used once, on its floor.
  const [resume, setResume] = useState<FightState | undefined>(saved?.fight);
  // What this run banked, once it has ended.
  const [banked, setBanked] = useState<Banked | null>(null);

  // While choosing, fetch the next floor's art, so it's there on arrival.
  useEffect(() => {
    if (!run || run.stage === "fight" || run.floor >= FLOORS) return;
    const next = run.floor + 1;
    new Image().src = depthFor(next).art;
    new Image().src = monsterArt(monsterForFloor(run.seed, next));
  }, [run]);

  // Save between fights. During a fight, the fight saves itself after
  // every move (see onSave below).
  useEffect(() => {
    if (!run) return;
    if (run.stage === "lost" || run.stage === "won") clearRun();
    else if (run.stage !== "fight") saveRun(run);
  }, [run]);

  const begin = (cls: ClassId) => {
    setRun(newRun(seed ?? randomSeed(), loadMeta(), cls));
    setBanked(null);
    sound.deal();
  };

  if (!run)
    return (
      <ClassSelect progress={progress()} onPick={begin} onLeave={onLeave} />
    );

  const { hero } = run;
  const scene = (
    <Scene depth={depthFor(run.floor)} dark={0.5 + darkness(run.floor) / 2} />
  );

  const again = () => {
    setRun(null);
    setBanked(null);
    sound.deal();
  };

  if (run.stage === "fight") {
    return (
      <Fight
        key={`${run.seed}:${run.floor}`}
        seed={floorSeed(run)}
        monster={monsterForFloor(run.seed, run.floor)}
        hero={hero}
        floor={run.floor}
        level={run.level}
        stepMs={stepMs}
        onLeave={onLeave}
        resume={resume}
        onSave={(fight) => saveRun(run, fight)}
        onDone={(fight) => {
          setResume(undefined);
          const before = progress();
          const won = fight.status === "won";
          // Beating a floor means reaching the one below it.
          recordFloor(won ? Math.min(FLOORS, run.floor + 1) : run.floor);
          const dealt = fight.monster.maxHp - fight.monster.hp;
          const next = endFight(run, fight.hero, won, dealt, fight.game.moves);
          if (next.stage === "level") sound.levelUp();
          if (next.stage === "lost" || next.stage === "won")
            setBanked(bank(next, before));
          setRun(next);
        }}
      />
    );
  }

  if (run.stage === "level") {
    const reached = run.level - run.pending + 1;
    return (
      <main class="descent">
        {scene}
        <p class="descent__eyebrow">Level {reached}</p>
        <h1 class="descent__title">Choose a skill</h1>
        <Divider />
        <p class="descent__hero">
          Max health +{LEVEL_HP} · Health {hero.hp} / {hero.maxHp}
        </p>
        <ul class="loot" role="list">
          {run.offers.map(({ id, rank }) => {
            const skill = SKILLS[id];
            return (
              <li key={id}>
                <button
                  type="button"
                  class="loot__card"
                  onClick={() => {
                    sound.deal();
                    setRun(chooseSkill(run, id));
                  }}
                >
                  <TileIcon suit={skill.suit} />
                  <span class="loot__name">
                    {skill.name} {ROMAN[rank]}
                    <span class="loot__tag">
                      {rank === 1 ? "New" : "Upgrade"}
                      {skill.kind === "passive" && " · Passive"}
                      {skill.cls && ` · ${CLASSES[skill.cls].name}`}
                    </span>
                  </span>
                  <span class="loot__text">{skill.ranks[rank - 1]}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </main>
    );
  }

  if (run.stage === "relic") {
    return (
      <main class="descent">
        {scene}
        <p class="descent__eyebrow">
          {isBossFloor(run.floor) ? "The boss is slain" : "The elite falls"}
        </p>
        <h1 class="descent__title">Claim a relic</h1>
        <Divider />
        <p class="descent__hero">
          Relics react to the board. Their effects set off cascades, which set
          off more relics.
        </p>
        <ul class="loot" role="list">
          {(run.relicOffers ?? []).map((id) => {
            const relic = RELICS[id];
            return (
              <li key={id}>
                <button
                  type="button"
                  class="loot__card relic-card"
                  onClick={() => {
                    sound.levelUp();
                    setRun(chooseRelic(run, id));
                  }}
                >
                  <RelicIcon id={id} size={40} />
                  <span class="loot__name">
                    {relic.name}
                    <span class="loot__tag">Relic</span>
                  </span>
                  <span class="loot__text">{relic.text}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </main>
    );
  }

  if (run.stage === "loot") {
    const next = run.floor + 1;
    return (
      <main class="descent">
        {scene}
        <p class="descent__eyebrow">Floor {run.floor} cleared</p>
        <h1 class="descent__title">Choose a reward</h1>
        <Divider />
        <p class="descent__hero">
          Health {hero.hp} / {hero.maxHp} · Gold {hero.gold} · Level {run.level}
        </p>
        <ul class="loot" role="list">
          {run.loot.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                class="loot__card"
                onClick={() => {
                  sound.deal();
                  setRun(chooseLoot(run, item.id));
                }}
              >
                <TileIcon suit={LOOT_ICON[item.id]} />
                <span class="loot__name">{item.name}</span>
                <span class="loot__text">{item.text}</span>
              </button>
            </li>
          ))}
        </ul>
        <p class="descent__next">
          {isShopFloor(run.floor)
            ? "A merchant waits by the stairs."
            : isBossFloor(run.floor)
              ? `${depthFor(next).name} open below you.`
              : isBossFloor(next)
                ? `A boss waits on floor ${next}.`
                : `Floor ${next} of ${FLOORS} lies below.`}
        </p>
      </main>
    );
  }

  if (run.stage === "shop") {
    const next = run.floor + 1;
    return (
      <main class="descent">
        {scene}
        <img class="merchant" src={merchant} alt="The merchant" />
        <p class="descent__eyebrow">Floor {run.floor}</p>
        <h1 class="descent__title">The merchant</h1>
        <Divider />
        <p class="descent__hero">
          Gold {hero.gold} · Health {hero.hp} / {hero.maxHp}
        </p>
        <p class="descent__next">
          {shopClosed(run)
            ? "The merchant packs up the rest."
            : buysPerVisit(hero) > 1
              ? "Two purchases this visit: the merchant knows a fellow rogue."
              : "One purchase per visit. Choose well."}
        </p>
        <ul class="loot" role="list">
          {run.stock.map((item) => {
            const ware = WARES[item.id];
            const closed = !item.sold && shopClosed(run);
            const short = !item.sold && hero.gold < item.price;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  class="loot__card"
                  disabled={item.sold || closed || short}
                  onClick={() => {
                    sound.buy();
                    setRun(buy(run, item.id));
                  }}
                >
                  <TileIcon suit={ware.suit} />
                  <span class="loot__name">
                    {ware.name}
                    <span class="shop__price">
                      {item.sold ? "Sold" : `${item.price} gold`}
                    </span>
                  </span>
                  <span class="loot__text">{ware.text}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          class="btn btn--primary"
          onClick={() => {
            sound.deal();
            setRun(leaveShop(run));
          }}
        >
          Descend to floor {next}
        </button>
        {isBossFloor(next) && <p class="descent__next">A boss waits below.</p>}
      </main>
    );
  }

  const won = run.stage === "won";
  const reached = won ? FLOORS : run.floor;
  return (
    <main class="descent">
      {scene}
      <p class="descent__eyebrow">{won ? "The Descent" : "Run over"}</p>
      <h1 class="descent__title">{won ? "Conquered" : "You fell"}</h1>
      <Divider />
      <p class="descent__summary">
        {won
          ? `You cleared all ${FLOORS} floors with ${hero.gold} gold.`
          : `You fell on floor ${reached} of ${FLOORS} with ${hero.gold} gold.`}
      </p>
      <p class="descent__gems">
        +{runGems(run)} gems
        {banked && ` · ${banked.gems} to spend`}
      </p>
      {banked?.unlocked.map((id) => (
        <p key={id} class="descent__unlock" role="status">
          <TileIcon suit={CLASSES[id].suit} />
          <span>
            New hero unlocked: <strong>The {CLASSES[id].name}</strong>
          </span>
        </p>
      ))}
      <p class="descent__best">Deepest floor reached: {bestFloor()}</p>
      {onAccount && (
        <PostRun run={run} onAccount={onAccount} onBoards={onBoards} />
      )}
      <div class="descent__actions">
        <button type="button" class="btn btn--primary" onClick={again}>
          Descend again
        </button>
        {onUpgrades && (
          <button type="button" class="btn" onClick={onUpgrades}>
            Upgrades
          </button>
        )}
        <button type="button" class="btn" onClick={onLeave}>
          Leave
        </button>
      </div>
    </main>
  );
}
