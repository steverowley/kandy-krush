import { useEffect, useRef, useState } from "preact/hooks";
import { isAdjacent, swapTiles, type Cell } from "../game/engine";
import {
  ABILITIES,
  OVERDRIVE_FULL,
  RELICS,
  SKILLS,
  activeSkills,
  attackDamage,
  fightOffers,
  levelProgress,
  levelUp,
  unspent,
  fireSkill,
  isReady,
  limits,
  newFight,
  playTurn,
  quartersMissing,
  rankOf,
  type Effects,
  type FightState,
  type Hero,
  type MonsterKind,
  type SkillId,
} from "../game/fight";
import { Monster, type Act, type Mood } from "../art/Monster";
import {
  ATTACKS,
  FLINCH_COUNT,
  abilityClip,
  another,
  attackClip,
  flinchClip,
  lengthOf,
  windupPose,
  type Clip,
} from "../art/clips";
import {
  CAST_FX,
  Drain,
  FX_MS,
  HeroFx,
  LANDS,
  type HeroAct,
  type HeroFxKind,
} from "../art/HeroFx";
import { darkness, depthFor } from "../art/depths";
import { Scene } from "../components/Scene";
import { isMuted, setMuted, sound } from "../audio/sound";
import { Board, type BoardFx } from "../game/view/Board";
import { RelicIcon } from "../art/RelicIcon";
import { TileIcon } from "../game/view/TileIcon";
import { useCascadePlayer } from "../game/view/useCascadePlayer";
import "./Descent.css";
import "./Fight.css";

const randomSeed = () => Math.floor(Math.random() * 2 ** 32);

const prefersReducedMotion = () =>
  typeof matchMedia === "function" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Props = {
  /** Fixed seed for tests; random otherwise. */
  seed?: number;
  /** Fixed monster for tests; chosen by the seed otherwise. */
  monster?: MonsterKind;
  /** Pause between cascade frames. 0 = apply moves instantly. */
  stepMs?: number;
  /** Leave the fight (back to the title screen). */
  onLeave?: () => void;
  /** The hero as an earlier floor left them; a fresh hero otherwise. */
  hero?: Hero;
  /** Which floor of the Descent this is, shown above the monster. */
  floor?: number;
  /** The hero's level in the Descent, shown in the hero bar. */
  level?: number;
  /**
   * Part of a run: the verdict hands the finished fight back here
   * instead of offering a rematch.
   */
  onDone?: (fight: FightState) => void;
  /** A fight already under way (from a save), instead of a fresh one. */
  resume?: FightState;
  /** Called with the fight as it stands after every move and skill. */
  onSave?: (fight: FightState) => void;
};

/** What the health bars and counters show, updated wave by wave. */
type View = { monsterHp: number; heroHp: number; armour: number; gold: number };

type Pop = {
  id: number;
  text: string;
  tone: "hurt" | "heal" | "guard";
  on: "foe" | "hero";
};

/** What the fight log says when each relic goes off. */
const RELIC_LINE: Record<string, string> = {
  storm: "Lightning!",
  ember: "Flames!",
  mirror: "The mirror sets off a bomb!",
  fang: "Gilded!",
  bell: "The Grave Bell tolls: every sword strikes!",
};

/** "The Cave Bat", but bosses' names already start with "The". */
const the = (m: MonsterKind) => (m.boss ? m.name : `The ${m.name}`);

const opening = (m: MonsterKind) =>
  m.boss
    ? `${m.name} rises from the dark!`
    : `A ${m.name} blocks the way. Match swords to strike!`;

const viewOf = (f: FightState): View => ({
  monsterHp: f.monster.hp,
  heroHp: f.hero.hp,
  armour: f.hero.armour,
  gold: f.hero.gold,
});

function describe(fx: Effects): string {
  const parts = [
    fx.damage && `${fx.damage} damage`,
    fx.armour && `+${fx.armour} armour`,
    fx.heal && `+${fx.heal} health`,
    fx.gold && `+${fx.gold} gold`,
  ].filter(Boolean);
  return parts.join(" · ") || "no effect";
}

function Meter({
  label,
  value,
  max,
  tone,
  ward = 0,
}: {
  label: string;
  value: number;
  max: number;
  tone: "monster" | "hero";
  /** Damage a Bone Ward will still soak. */
  ward?: number;
}) {
  return (
    <div
      class={`meter meter--${tone}`}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <div class="meter__fill" style={{ width: `${(value / max) * 100}%` }} />
      <span class="meter__text">
        {value.toLocaleString("en-GB")} / {max.toLocaleString("en-GB")}
        {ward > 0 && (
          <span class="meter__ward">
            {" "}
            · Ward {ward.toLocaleString("en-GB")}
          </span>
        )}
      </span>
    </div>
  );
}

/** One fight: the board against a monster that strikes back. */
export function Fight({
  seed,
  monster: fixedMonster,
  stepMs = prefersReducedMotion() ? 0 : 240,
  onLeave,
  hero: startHero,
  floor,
  level,
  onDone,
  resume,
  onSave,
}: Props) {
  const [fight, setFight] = useState<FightState>(
    () => resume ?? newFight(seed ?? randomSeed(), fixedMonster, startHero),
  );
  const player = useCascadePlayer(stepMs, fight.game.board);
  const [view, setView] = useState<View>(() => viewOf(fight));
  const [selected, setSelected] = useState<Cell | null>(null);
  const [line, setLine] = useState(() =>
    resume
      ? `Back in the fight with ${the(fight.monster)}.`
      : opening(fight.monster),
  );
  const [pops, setPops] = useState<Pop[]>([]);
  const [hit, setHit] = useState<"hero" | null>(null);
  // What the monster is acting out right now.
  const [act, setAct] = useState<Act | null>(null);
  const actId = useRef(0);
  const lastFlinch = useRef(-1);
  // The hero's abilities playing right now.
  const [heroActs, setHeroActs] = useState<HeroAct[]>([]);
  const [drains, setDrains] = useState<number[]>([]);
  const [mending, setMending] = useState(0);
  // Its next attack, picked ahead so its wind-up can warn you.
  const [nextAttack, setNextAttack] = useState(() => another(ATTACKS, -1));
  const [over, setOver] = useState(() => fight.status !== "fighting");
  // True from a valid swap until its cascade and the monster's reply finish.
  const [resolving, setResolving] = useState(false);
  // A skill waiting for the player to tap its target tile.
  const [aiming, setAiming] = useState<SkillId | null>(null);
  // Relic effects on the board, the chain counter and screen shake.
  const [effects, setEffects] = useState<BoardFx[]>([]);
  const [chain, setChain] = useState(0);
  const [shake, setShake] = useState<0 | 1 | 2>(0);
  const fxId = useRef(0);
  const [muted, setMutedState] = useState(isMuted);
  // Bumped when a new fight starts, so a stale turn stops mid-way.
  const turn = useRef(0);
  const popId = useRef(0);

  const { monster, hero } = fight;

  // Keep the save up to date. The state is the move's final result, so
  // leaving mid-animation resumes after it, never before.
  useEffect(() => {
    onSave?.(fight);
  }, [fight]);

  const pop = (text: string, tone: Pop["tone"], on: Pop["on"]) => {
    const id = ++popId.current;
    setPops((p) => [...p, { id, text, tone, on }]);
    setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 900);
  };

  const perform = (clip: Clip) => {
    if (stepMs > 0) setAct({ id: ++actId.current, clip });
  };

  const flinch = (damage: number, marked = true) => {
    lastFlinch.current = another(FLINCH_COUNT, lastFlinch.current);
    perform(
      flinchClip(
        lastFlinch.current,
        damage > monster.maxHp * 0.12,
        marked ? "slash" : null,
      ),
    );
  };

  /** Play one of the hero's abilities over the monster. */
  const show = (kind: HeroFxKind) => {
    if (stepMs === 0) return;
    const id = ++actId.current;
    // A long chain replaces old effects rather than piling them up.
    setHeroActs((a) => [...a.slice(-2), { id, kind }]);
    setTimeout(() => setHeroActs((a) => a.filter((x) => x.id !== id)), FX_MS);
  };

  const drain = () => {
    if (stepMs === 0) return;
    const id = ++actId.current;
    setDrains((d) => [...d.slice(-1), id]);
    setTimeout(() => setDrains((d) => d.filter((x) => x !== id)), FX_MS);
  };

  const quake = () => {
    if (stepMs === 0) return;
    setShake(2);
    setTimeout(() => setShake(0), 400);
  };

  const flash = () => {
    setHit("hero");
    setTimeout(() => setHit(null), 320);
  };

  const swap = async (a: Cell, b: Cell) => {
    setSelected(null);
    setAiming(null);
    const result = playTurn(fight, a, b);
    if (!result.ok) {
      sound.refuse();
      setLine(
        result.reason === "no-match"
          ? "No match. The tiles slide back."
          : "Only neighbouring tiles can swap.",
      );
      return;
    }

    const token = ++turn.current;
    setResolving(true);
    try {
      const next = result.state;
      setFight(next);
      let shown = view;
      // One move only restores so much, however long its chain.
      let { heal: healLeft, armour: armourLeft } = result.total;
      const done = await player.play(
        swapTiles(fight.game.board, a, b),
        result.steps,
        next.game.board,
        (step, i) => {
          const fx = result.waves[i]!;
          const heal = Math.min(fx.heal, healLeft);
          const armour = Math.min(fx.armour, armourLeft);
          healLeft -= heal;
          armourLeft -= armour;
          shown = {
            monsterHp: Math.max(0, shown.monsterHp - fx.damage),
            heroHp: Math.min(hero.maxHp, shown.heroHp + heal),
            armour: shown.armour + armour,
            gold: shown.gold + fx.gold,
          };
          setView(shown);
          setLine(`Wave ${step.depth}: ${describe({ ...fx, heal, armour })}`);
          if (fx.damage) {
            pop(`−${fx.damage}`, "hurt", "foe");
            // Whose blow is it? Class abilities strike in their own way.
            const swords = step.matches.some((m) => m.suit === "sword");
            const own: HeroFxKind | null =
              step.bombBlasts > 0 && rankOf(hero, "volatile") > 0
                ? "volatile"
                : swords && hero.primed
                  ? "stab"
                  : swords &&
                      rankOf(hero, "rage") > 0 &&
                      quartersMissing(hero) > 0
                    ? "chop"
                    : null;
            if (own) show(own);
            flinch(fx.damage, !own);
            if (rankOf(hero, "bloodlust") > 0 && fx.heal > 0) drain();
          }
          if (heal)
            pop(`+${heal}${heal < fx.heal ? " max" : ""}`, "heal", "hero");
          if (armour)
            pop(
              `+${armour}${armour < fx.armour ? " max" : ""}`,
              "guard",
              "hero",
            );
          if (step.proc && step.procCells) {
            const id = ++fxId.current;
            setEffects((e) => [
              ...e.slice(-5),
              { id, kind: step.proc!, cells: step.procCells! },
            ]);
            setLine(
              `${RELIC_LINE[step.proc] ?? "A relic flares!"} ${describe({ ...fx, heal, armour })}`,
            );
          }
          if (step.depth >= 3) setChain(step.depth);
          const big = step.depth >= 6 || step.bombBlasts >= 2 || step.proc;
          if (big || step.depth >= 4) setShake(big ? 2 : 1);
          sound.wave(
            step.depth,
            step.matches.map((m) => m.suit),
          );
          if (step.bombBlasts > 0) sound.bomb();
        },
      );
      if (!done || turn.current !== token) return;

      const { total, attack, poison, events, warded } = result;
      setEffects([]);
      setShake(0);
      setTimeout(() => turn.current === token && setChain(0), 900);
      if (poison) {
        pop(`−${poison}`, "hurt", "foe");
        show("poison");
      }
      if (result.echo) pop(`echo −${result.echo}`, "hurt", "foe");
      if (result.surged) {
        sound.levelUp();
        pop("OVERDRIVE", "guard", "hero");
      }
      if (warded) pop(`ward −${warded}`, "guard", "foe");
      if (next.status === "won" && !attack) {
        setView(viewOf(next));
        setLine(`${the(monster)} falls!`);
        sound.victory();
        setOver(true);
        return;
      }
      setLine(
        events.length > 0
          ? events.join(" ")
          : (result.steps.length > 1
              ? `${result.steps.length}-wave chain! ${describe(total)}`
              : describe(total)) + (poison ? ` · poison ${poison}` : ""),
      );
      if (events.length > 0) {
        const used = next.monster.used ?? [];
        const fresh = used.filter((id) => !monster.used?.includes(id));
        for (const id of ["divide", "ward"] as const) {
          if (!fresh.includes(id)) continue;
          const clip = abilityClip(monster, id);
          perform(clip);
          sound.monsterAttack();
          if (stepMs > 0) await wait(lengthOf(clip) + 120);
          if (turn.current !== token) return;
        }
      } else if (
        !attack &&
        monster.abilities?.includes("regen") &&
        next.monster.hp < monster.maxHp
      )
        perform(abilityClip(monster, "regen"));

      if (attack) {
        const clip = attackClip(monster, nextAttack, {
          bites: attack.bites,
          drained: attack.drained,
          enraged:
            monster.abilities?.includes("enrage") &&
            attack.damage > monster.damage,
        });
        if (stepMs > 0) await wait(stepMs * 1.2);
        if (turn.current !== token) return;
        perform(clip);
        // The blow lands on the strike pose, not before.
        if (stepMs > 0) await wait(clip.impact);
        if (turn.current !== token) return;
        setNextAttack(another(ATTACKS, nextAttack));
        const hurt = attack.taken;
        setView(viewOf(next));
        if (attack.blocked) sound.block();
        if (hurt) {
          sound.monsterAttack();
          flash();
          pop(`−${hurt}`, "hurt", "hero");
        }
        if (attack.riposte) {
          show("riposte");
          setTimeout(
            () => {
              if (turn.current !== token) return;
              pop(`−${attack.riposte}`, "hurt", "foe");
              flinch(attack.riposte, false);
            },
            stepMs > 0 ? LANDS.riposte : 0,
          );
        }
        if (attack.mended) pop(`+${attack.mended}`, "heal", "hero");
        setLine(
          `${the(monster)} ${attack.bites ? "bites twice" : "strikes"} for ${attack.damage.toLocaleString("en-GB")}` +
            (attack.blocked === attack.damage
              ? ", but your armour blocks it all."
              : attack.blocked
                ? `. Your armour blocks ${attack.blocked.toLocaleString("en-GB")}.`
                : ".") +
            (hurt && hurt < attack.damage - attack.blocked
              ? ` You hold on, losing ${hurt.toLocaleString("en-GB")}.`
              : "") +
            (attack.riposte ? ` You strike back for ${attack.riposte}` : "") +
            (attack.mended
              ? ` and recover ${attack.mended}.`
              : attack.riposte
                ? "."
                : "") +
            (attack.drained ? " Its curse drains your skills." : ""),
        );
        if (next.status === "lost") {
          sound.defeat();
          setOver(true);
        } else if (next.status === "won") {
          setLine(`${the(monster)} falls to your riposte!`);
          sound.victory();
          setOver(true);
        }
      } else {
        setView(viewOf(next));
      }
    } finally {
      // A newer turn or a new fight owns the lock now.
      if (turn.current === token) setResolving(false);
    }
  };

  const cast = (id: SkillId, target?: Cell) => {
    if (resolving || over) return;
    const skill = SKILLS[id];
    if (skill.target && !target) {
      // Tap the skill again to put it away.
      if (aiming === id) {
        setAiming(null);
        setLine(`${skill.name} put away.`);
      } else {
        setAiming(id);
        setSelected(null);
        setLine("Tap a tile to turn it into a bomb.");
      }
      return;
    }
    setAiming(null);
    const result = fireSkill(fight, id, target);
    if (!result.ok) {
      if (result.reason === "needs-target") {
        sound.refuse();
        setLine("That tile is already a bomb.");
      }
      return;
    }
    const next = result.state;
    setFight(next);
    setSelected(null);
    sound.skill(skill.suit);
    const kind = CAST_FX[id];
    if (kind) show(kind);

    // The numbers, the flinch and the kill wait for the blow to land.
    const land = () => {
      setView(viewOf(next));
      if (result.planted) {
        player.reset(next.game.board);
        const fx = ++fxId.current;
        setEffects([{ id: fx, kind: "firebomb", cells: [result.planted] }]);
      }
      if (result.damage) {
        pop(`−${result.damage}`, "hurt", "foe");
        flinch(result.damage, false);
        sound.bomb();
        quake();
      }
      if (result.heal) {
        pop(`+${result.heal}`, "heal", "hero");
        if (stepMs > 0) setMending(++actId.current);
      }
      setLine(
        result.planted
          ? `${skill.name}! A bomb is planted and the flames burn for ${result.damage}.`
          : result.primed
            ? `${skill.name}! Your next move's swords hit ${result.primed}× as hard.`
            : result.damage
              ? `${skill.name} hits for ${result.damage}!`
              : result.heal
                ? `${skill.name} heals ${result.heal}.`
                : result.delay
                  ? `${skill.name}! ${the(monster)} attacks ${result.delay} ${result.delay === 1 ? "move" : "moves"} later.`
                  : `${skill.name} fizzles: nothing to use.`,
      );
      if (next.status === "won") {
        setLine(`${the(monster)} falls!`);
        sound.victory();
        setOver(true);
      }
    };

    if (stepMs === 0 || !kind) {
      land();
      return;
    }
    const token = ++turn.current;
    setResolving(true);
    setTimeout(() => {
      if (turn.current !== token) return;
      land();
      setResolving(false);
    }, LANDS[kind]);
  };

  const select = (cell: Cell) => {
    if (resolving || over) return;
    if (aiming) {
      cast(aiming, cell);
      return;
    }
    if (selected && selected.row === cell.row && selected.col === cell.col)
      setSelected(null);
    else if (selected && isAdjacent(selected, cell)) void swap(selected, cell);
    else {
      sound.select();
      setSelected(cell);
    }
  };

  const restart = () => {
    turn.current++;
    const next = newFight(randomSeed(), fixedMonster);
    setFight(next);
    player.reset(next.game.board);
    setView(viewOf(next));
    setSelected(null);
    setPops([]);
    setAct(null);
    setOver(false);
    setResolving(false);
    setLine(opening(next.monster));
    sound.deal();
  };

  // A level earned mid-fight pauses it for a pick of three.
  const levelling =
    !resolving && fight.status === "fighting" && unspent(hero) > 0;
  const shownLevel = hero.level ?? level;
  const spend = (id: SkillId | null) => {
    const next = levelUp(fight, id);
    if (next === fight) return;
    setFight(next);
    setView(viewOf(next));
    sound.levelUp();
    if (id) setLine(`${SKILLS[id].name} learned.`);
  };

  const countdown =
    monster.countdown === 1
      ? "Attacks next move"
      : `Attacks in ${monster.countdown} moves`;

  const depth = depthFor(floor);
  const frenzy = hero.frenzy ?? 0;
  // Rage burns by the health on show, so it flares as the blow lands.
  const rage =
    rankOf(hero, "rage") > 0
      ? quartersMissing({ ...hero, hp: view.heroHp })
      : 0;
  const mood: Mood =
    over && fight.status === "won"
      ? "slain"
      : monster.countdown === 1
        ? "looming"
        : "idle";

  return (
    <main
      class={[
        "fight",
        aiming && "is-aiming",
        frenzy > 0 && "is-frenzy",
        hero.primed && "is-primed",
        hit === "hero" && "is-struck",
        shake === 1 && "is-shaking",
        shake === 2 && "is-quaking",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Scene
        depth={depth}
        dark={darkness(floor, view.heroHp / hero.maxHp)}
        flare={chain >= 3}
        blaze={frenzy > 0}
      />

      <section class="foe" aria-label="Monster">
        <Monster
          kind={monster}
          mood={mood}
          act={act}
          rest={mood === "looming" ? windupPose(monster, nextAttack) : 0}
        >
          {rankOf(hero, "poison") > 0 && !over && (
            <div class="sickly" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
          )}
          <HeroFx acts={heroActs} />
        </Monster>

        <header class="foe__head">
          <div class="foe__title">
            {floor !== undefined && (
              <p class="foe__where">
                <span class="foe__floor">
                  Floor {floor}
                  {monster.boss && " · Boss"}
                  {monster.elite && " · Elite"}
                </span>
                <span class="foe__depth">{depth.name}</span>
              </p>
            )}
            <h1 class="foe__name">{monster.name}</h1>
            {monster.abilities && (
              <ul class="foe__abilities" aria-label="Abilities">
                {monster.abilities.map((id) => (
                  <li key={id}>
                    <button
                      type="button"
                      class="ability"
                      onClick={() =>
                        setLine(`${ABILITIES[id].name}: ${ABILITIES[id].text}.`)
                      }
                    >
                      {ABILITIES[id].name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div class="foe__tools">
            <button
              type="button"
              class="tool"
              aria-label={muted ? "Sound off" : "Sound on"}
              aria-pressed={!muted}
              onClick={() => {
                setMuted(!muted);
                setMutedState(!muted);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9.5v5h3.5L12 19V5L7.5 9.5Z" />
                {muted ? (
                  <path d="m16 9.5 5 5m0-5-5 5" />
                ) : (
                  <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
                )}
              </svg>
            </button>
            <button
              type="button"
              class="tool"
              aria-label="Flee"
              onClick={onLeave}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M13 4H5v16h8M10 12h10m-4-4 4 4-4 4" />
              </svg>
            </button>
          </div>
        </header>

        <div class="foe__foot">
          <p
            class={`foe__intent${monster.countdown === 1 ? " is-close" : ""}`}
            data-testid="intent"
          >
            {countdown} ·{" "}
            <strong>{attackDamage(monster).toLocaleString("en-GB")}</strong>{" "}
            damage
            {monster.abilities?.includes("swarm") && " in two bites"}
          </p>
          <Meter
            label={`${monster.name} health`}
            value={view.monsterHp}
            max={monster.maxHp}
            tone="monster"
            ward={monster.ward}
          />
        </div>
        <div class="pops pops--foe" aria-hidden="true">
          {pops
            .filter((p) => p.on === "foe")
            .map((p) => (
              <span key={p.id} class={`pop pop--${p.tone}`}>
                {p.text}
              </span>
            ))}
        </div>
      </section>

      <Drain ids={drains} />

      <p class="fight__line" role="status" aria-live="polite">
        {line}
      </p>

      <div class="board-wrap">
        {chain >= 3 && (
          <p
            key={chain}
            class={`chain${chain >= 8 ? " chain--huge" : ""}`}
            aria-hidden="true"
          >
            ×{chain} <span>chain</span>
          </p>
        )}
        <Board
          effects={effects}
          board={player.shown}
          selected={selected}
          clearing={player.clearing}
          busy={resolving || over}
          onSelect={select}
          onSwap={(a, b) => void swap(a, b)}
        />
      </div>

      <section
        class={`hero${hit === "hero" ? " is-hit" : ""}`}
        aria-label="You"
      >
        {rage > 0 && (
          <div class="rage" style={{ "--rage": rage }} aria-hidden="true" />
        )}
        {mending > 0 && <div key={mending} class="mend" aria-hidden="true" />}
        <div class="hero__power">
          <div
            class={`hero__od${frenzy > 0 ? " is-frenzy" : ""}`}
            role="meter"
            aria-label="Overdrive"
            aria-valuemin={0}
            aria-valuemax={OVERDRIVE_FULL}
            aria-valuenow={frenzy > 0 ? OVERDRIVE_FULL : (hero.overdrive ?? 0)}
            title="Overdrive: big chains fill it; when full, 3 moves of frenzy"
          >
            <div
              class="hero__od-fill"
              style={{
                transform: `scaleX(${frenzy > 0 ? frenzy / 3 : Math.min(1, (hero.overdrive ?? 0) / OVERDRIVE_FULL)})`,
              }}
            />
            <span class="hero__od-text">
              {frenzy > 0 ? `Overdrive · ${frenzy}` : "Overdrive"}
            </span>
          </div>
          {(hero.relics?.length ?? 0) > 0 && (
            <ul class="hero__relics" aria-label="Relics">
              {hero.relics!.map((id) => (
                <li key={id}>
                  <button
                    type="button"
                    class="relic"
                    aria-label={RELICS[id].name}
                    onClick={() =>
                      setLine(`${RELICS[id].name}: ${RELICS[id].text}`)
                    }
                  >
                    <RelicIcon id={id} size={20} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div class="hero__row">
          {shownLevel !== undefined && (
            <span class="hero__level">Lv {shownLevel}</span>
          )}
          <Meter
            label="Your health"
            value={view.heroHp}
            max={hero.maxHp}
            tone="hero"
          />
          <span
            class="hero__stat"
            title={`Armour: blocks the next attack. You can carry ${limits(hero).armour}.`}
          >
            <TileIcon suit="shield" />
            <span data-testid="armour">{view.armour}</span>
            <span class="hero__most">/{limits(hero).armour}</span>
            <span class="visually-hidden"> armour</span>
          </span>
          <span class="hero__stat" title="Gold">
            <TileIcon suit="coin" />
            <span data-testid="gold">{view.gold}</span>
            <span class="visually-hidden"> gold</span>
          </span>
          {hero.xp !== undefined && (
            <div
              class="hero__xp"
              role="meter"
              aria-label="Experience"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(levelProgress(hero.xp) * 100)}
            >
              <div
                class="hero__xp-fill"
                style={{ transform: `scaleX(${levelProgress(hero.xp)})` }}
              />
            </div>
          )}
        </div>

        <div class="pops pops--hero" aria-hidden="true">
          {pops
            .filter((p) => p.on === "hero")
            .map((p) => (
              <span key={p.id} class={`pop pop--${p.tone}`}>
                {p.text}
              </span>
            ))}
        </div>
      </section>

      {activeSkills(hero).length > 0 && (
        <section class="skills" aria-label="Skills">
          {activeSkills(hero).map((skill) => {
            const charge = hero.charge?.[skill.id] ?? 0;
            const ready = isReady(hero, skill.id);
            const spent = skill.id === "smoke" && hero.smoked;
            const aimed = aiming === skill.id;
            return (
              <button
                key={skill.id}
                type="button"
                class={`skill skill--${skill.suit}${ready ? " is-ready" : ""}${aimed ? " is-aiming" : ""}`}
                disabled={!ready || resolving || over}
                aria-pressed={skill.target ? aimed : undefined}
                onClick={() => cast(skill.id)}
                aria-label={
                  ready
                    ? `${skill.name}, ready`
                    : spent
                      ? `${skill.name}, used until the next attack`
                      : `${skill.name}, ${charge} of ${skill.cost} charged`
                }
              >
                <span
                  class="skill__fill"
                  aria-hidden="true"
                  style={{
                    transform: `scaleX(${Math.min(1, charge / skill.cost)})`,
                  }}
                />
                <TileIcon suit={skill.suit} />
                <span class="skill__name">{skill.name}</span>
              </button>
            );
          })}
        </section>
      )}

      {levelling && (
        <div class="fight__over">
          <div
            class="verdict levelup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="levelup-title"
          >
            <h2 id="levelup-title" class="verdict__title">
              Level {(hero.level ?? 1) + 1}
            </h2>
            <p class="verdict__text">Max health +4. Choose one:</p>
            <ul class="loot" role="list">
              {fightOffers(fight).map(({ id, rank }) => {
                const skill = SKILLS[id];
                return (
                  <li key={id}>
                    <button
                      type="button"
                      class="loot__card"
                      onClick={() => spend(id)}
                    >
                      <TileIcon suit={skill.suit} />
                      <span class="loot__name">
                        {skill.name} {["", "I", "II", "III"][rank]}
                        <span class="loot__tag">
                          {rank === 1 ? "New" : "Upgrade"}
                          {skill.kind === "passive" && " · Passive"}
                        </span>
                      </span>
                      <span class="loot__text">{skill.ranks[rank - 1]}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {fightOffers(fight).length === 0 && (
              <button
                type="button"
                class="btn btn--primary"
                onClick={() => spend(null)}
              >
                Every skill is mastered: take the health
              </button>
            )}
          </div>
        </div>
      )}

      {over && (
        <div class="fight__over">
          <div
            class="verdict"
            role="dialog"
            aria-modal="true"
            aria-labelledby="verdict-title"
          >
            <h2 id="verdict-title" class="verdict__title">
              {fight.status === "won" ? "Victory" : "Defeated"}
            </h2>
            <p class="verdict__text">
              {fight.status === "won"
                ? `${the(monster)} is slain. You found ${hero.gold} gold.`
                : `${the(monster)} was too much this time.`}
            </p>
            {onDone ? (
              <div class="verdict__actions">
                <button
                  type="button"
                  class="btn btn--primary"
                  onClick={() => onDone(fight)}
                  ref={(el) => el?.focus()}
                >
                  {fight.status === "won" ? "Claim your reward" : "Continue"}
                </button>
              </div>
            ) : (
              <div class="verdict__actions">
                <button
                  type="button"
                  class="btn btn--primary"
                  onClick={restart}
                  ref={(el) => el?.focus()}
                >
                  {fight.status === "won" ? "Fight again" : "Try again"}
                </button>
                <button type="button" class="btn" onClick={onLeave}>
                  Leave
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
