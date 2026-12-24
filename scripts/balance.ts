/**
 * Balance bot: plays many Descents per class and reports how deep each
 * class gets. It judges moves only by what a player can see (the first
 * wave of each swap), not by the hidden refills.
 *
 *   npx vite-node scripts/balance.ts [runs per class] [class,class]
 *
 * One process, one core. Don't fan it out in parallel.
 */
import {
  findMatches,
  findValidMoves,
  swapTiles,
  type CascadeStep,
  type Cell,
} from "../src/game/engine";
import {
  CLASSES,
  CLASS_IDS,
  SKILLS,
  activeSkills,
  effectsOfWave,
  fireSkill,
  fightOffers,
  isReady,
  levelUp,
  newFight,
  unspent,
  type RelicId,
  newHero,
  playTurn,
  type ClassId,
  type HeroClass,
  type FightState,
  type SkillId,
} from "../src/game/fight";
import {
  FLOORS,
  GROWTH,
  TIERS,
  WARES,
  buy,
  chooseLoot,
  chooseRelic,
  chooseSkill,
  endFight,
  floorSeed,
  leaveShop,
  monsterForFloor,
  newRun,
  type RunState,
} from "../src/game/run";
import { UPGRADES, type Meta } from "../src/game/meta";

const RUNS = Number(process.argv[2]) || 200;
/**
 * Try numbers without editing the game:
 *   TUNE='{"tiers":{"hp":[1,5,30,90,110,130]},"classes":{"rogue":{"maxHp":34}}}'
 */
const TUNE = JSON.parse(process.env.TUNE ?? "{}") as {
  hp?: [number, number];
  damage?: [number, number];
  tiers?: Partial<typeof TIERS>;
  classes?: Partial<Record<ClassId, Partial<HeroClass>>>;
};
if (TUNE.hp) Object.assign(GROWTH, { hp: TUNE.hp });
if (TUNE.damage) Object.assign(GROWTH, { damage: TUNE.damage });
Object.assign(TIERS, TUNE.tiers);
for (const [id, c] of Object.entries(TUNE.classes ?? {}))
  Object.assign(CLASSES[id as ClassId], c);
/** META=max: play with every permanent upgrade bought. */
const META: Meta | undefined =
  process.env.META === "max"
    ? {
        gems: 0,
        upgrades: Object.fromEntries(
          Object.values(UPGRADES).map((u) => [u.id, u.costs.length]),
        ),
      }
    : undefined;
/** Per floor: fights, moves, and the lowest health reached (0 to 1). */
let FLOOR: {
  n: number;
  moves: number;
  low: number;
  lost: number;
  hit: number;
  maxHp: number;
}[] = [];
/** Totals across every fight, for working out where a class is weak. */
const STATS = {
  attacks: 0,
  blocked: 0,
  taken: 0,
  riposte: 0,
  dealt: 0,
  procs: 0,
};
const MOVES = { total: 0, late: 0, lateFights: 0, maxHit: 0 };
/** Where the damage came from (STATS=1). */
const SRC = {
  tiles: 0,
  echo: 0,
  skills: 0,
  riposte: 0,
  poison: 0,
  frenzyMoves: 0,
  moves: 0,
};
/** How many runs ended on each floor. */
const FELL: Record<number, number> = {};
/** Start further along the seed list, to split a batch across processes. */
const OFFSET = Number(process.env.OFFSET) || 0;

/** The move that looks best from its first wave. */
function bestMove(f: FightState): [Cell, Cell] | null {
  let best: [Cell, Cell] | null = null;
  let bestScore = -1;
  const { hero, monster } = f;
  const hurt = hero.hp / hero.maxHp;
  for (const [a, b] of findValidMoves(f.game.board)) {
    const matches = findMatches(swapTiles(f.game.board, a, b));
    const fx = effectsOfWave(
      { depth: 1, matches, bombBlasts: 0 } as unknown as CascadeStep,
      hero,
    );
    // Armour only matters up to the next hit; the rest breaks unused.
    const need = Math.max(0, monster.damage - hero.armour);
    const armour = Math.min(fx.armour, need);
    const score =
      fx.damage +
      armour * (monster.countdown <= 1 ? 1.2 : 0.5) +
      fx.heal * (hurt < 0.5 ? 1.2 : 0.3) +
      fx.gold * 0.25 +
      (fx.damage >= monster.hp ? 1000 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = [a, b];
    }
  }
  return best;
}

function fireSkills(f: FightState, next: [Cell, Cell] | null): FightState {
  for (const s of activeSkills(f.hero)) {
    if (!isReady(f.hero, s.id)) continue;
    // SKIP=smoke,mend: play without some skills, to see what they carry.
    if (process.env.SKIP?.split(",").includes(s.id)) continue;
    const { hero, monster } = f;
    const want: Record<SkillId, boolean> = {
      fireball: true,
      bash: true,
      mend: hero.hp < hero.maxHp * 0.6,
      smoke: monster.countdown === 1,
      backstab: true,
      firebomb: next !== null,
    } as Record<SkillId, boolean>;
    if (!want[s.id]) continue;
    const before = f.monster.hp;
    const r = fireSkill(f, s.id, SKILLS[s.id].target ? next![0] : undefined);
    if (r.ok) {
      SRC.skills += before - r.state.monster.hp;
      f = r.state;
    }
  }
  return f;
}

function playFight(run: RunState): { f: FightState; dealt: number } {
  let f = newFight(
    floorSeed(run),
    monsterForFloor(run.seed, run.floor),
    run.hero,
  );
  const at = (FLOOR[run.floor] ??= {
    n: 0,
    moves: 0,
    low: 0,
    lost: 0,
    hit: 0,
    maxHp: 0,
  });
  let low = 1;
  at.n++;
  at.maxHp += run.hero.maxHp;
  for (let moves = 0; f.status === "fighting" && moves < 400; moves++) {
    at.moves++;
    let move = bestMove(f);
    f = fireSkills(f, move);
    if (f.status !== "fighting") break;
    move = bestMove(f);
    if (!move) break;
    const r = playTurn(f, move[0], move[1]);
    if (!r.ok) break;
    if (r.attack) {
      STATS.attacks++;
      STATS.blocked += r.attack.blocked;
      STATS.taken += r.attack.taken;
      STATS.riposte += r.attack.riposte;
    }
    STATS.dealt += r.total.damage;
    SRC.echo += r.echo;
    SRC.tiles += r.total.damage - r.echo;
    SRC.riposte += r.attack?.riposte ?? 0;
    SRC.poison += r.poison;
    SRC.frenzyMoves += (f.hero.frenzy ?? 0) > 0 ? 1 : 0;
    SRC.moves++;
    MOVES.maxHit = Math.max(MOVES.maxHit, r.total.damage);
    if (run.floor >= 20) MOVES.late++;
    STATS.procs += r.procs;
    f = r.state;
    at.hit += Math.log(1 + r.total.damage);
    low = Math.min(low, f.hero.hp / f.hero.maxHp);
    // Mid-fight level-ups: take the first skill in the bot's order.
    while (f.status === "fighting" && unspent(f.hero) > 0) {
      const offers = fightOffers(f);
      const pick = SKILL_ORDER.find((id) => offers.some((o) => o.id === id));
      f = levelUp(f, pick ?? null);
    }
  }
  at.low += low;
  if (f.status !== "won") at.lost++;
  if (run.floor >= 20) MOVES.lateFights++;
  return { f, dealt: f.monster.maxHp - f.monster.hp };
}

/** Class skills first, then the order a sensible player might take. */
const SKILL_ORDER: SkillId[] = [
  ...((process.env.FIRST?.split(",") ?? []) as SkillId[]),
  "riposte",
  "bash",
  "backstab",
  "poison",
  "firebomb",
  "volatile",
  "rage",
  "bloodlust",
  "fireball",
  "thickskin",
  "secondwind",
  "mend",
  "smoke",
];

function playRun(seed: number, cls: ClassId | "none"): RunState {
  let run = newRun(seed, META, cls === "none" ? "knight" : cls);
  // The phase 4 hero, for comparison: no class, no class skills.
  if (cls === "none") run = { ...run, hero: { ...newHero(), skills: {} } };
  for (let guard = 0; guard < 500; guard++) {
    switch (run.stage) {
      case "fight": {
        const { f, dealt } = playFight(run);
        run = endFight(run, f.hero, f.status === "won", dealt);
        break;
      }
      case "relic": {
        const order = ["storm", "echo", "ember", "mirror", "bell", "fang"];
        const pick = order.find((id) =>
          run.relicOffers?.includes(id as RelicId),
        ) as RelicId;
        run = chooseRelic(run, pick);
        // NORELIC=1: measure the game without relics.
        if (process.env.NORELIC)
          run = { ...run, hero: { ...run.hero, relics: [] } };
        break;
      }
      case "level": {
        const pick = SKILL_ORDER.find((id) =>
          run.offers.some((o) => o.id === id),
        )!;
        run = chooseSkill(run, pick);
        break;
      }
      case "loot": {
        const h = run.hero;
        const ids = run.loot.map((l) => l.id);
        const pick =
          (h.hp < h.maxHp * 0.5 && ids.find((i) => i === "draught")) ||
          ids.find((i) => i === "heart") ||
          ids.find((i) => i === "whetstone") ||
          ids[0]!;
        run = chooseLoot(run, pick);
        break;
      }
      case "shop": {
        for (const item of run.stock) {
          const h = run.hero;
          const want =
            item.id === "potion"
              ? h.hp < h.maxHp * 0.6
              : item.id !== "tonic" || activeSkills(h).length > 0;
          if (want && WARES[item.id]) run = buy(run, item.id);
        }
        run = leaveShop(run);
        break;
      }
      default:
        return run;
    }
  }
  return run;
}

const only = process.argv[3]?.split(",");
for (const cls of ["none", ...CLASS_IDS] as const) {
  if (only && !only.includes(cls)) continue;
  FLOOR = [];
  let floors = 0;
  let wins = 0;
  let damage = 0;
  const reached = { 5: 0, 11: 0 };
  for (let i = 0; i < RUNS; i++) {
    const run = playRun(((i + OFFSET) * 2654435761) >>> 0, cls);
    const floor = run.stage === "won" ? FLOORS : run.floor;
    if (run.stage !== "won") FELL[floor] = (FELL[floor] ?? 0) + 1;
    MOVES.total += run.moves ?? 0;
    floors += floor;
    if (run.stage === "won") wins++;
    damage += run.damage;
    if (floor >= 5) reached[5]++;
    if (floor >= 11) reached[11]++;
  }
  const pct = (n: number) => `${Math.round((100 * n) / RUNS)}%`;
  console.log(
    `${cls.padEnd(10)} avg floor ${(floors / RUNS).toFixed(1).padStart(4)}` +
      `  wins ${pct(wins).padStart(4)}` +
      `  floor 5+ ${pct(reached[5]).padStart(4)}` +
      `  floor 11+ ${pct(reached[11]).padStart(4)}` +
      `  damage/run ${Math.round(damage / RUNS)}`,
  );
  if (process.env.FLOORS)
    console.log(
      FLOOR.map(
        (f, i) =>
          `${i}: ${(f.moves / f.n).toFixed(1)} moves, low ${Math.round((100 * f.low) / f.n)}%, lost ${f.lost}/${f.n}, typical hit ${Math.round(Math.exp(f.hit / Math.max(1, f.moves)))}, maxHp ${Math.round(f.maxHp / f.n)}`,
      )
        .filter(Boolean)
        .join("\n"),
    );
  if (process.env.STATS) console.log(cls, JSON.stringify(STATS));
  if (process.env.STATS) console.log(cls, "fell on", JSON.stringify(FELL));
  if (process.env.STATS) {
    const sum = SRC.tiles + SRC.echo + SRC.skills + SRC.riposte + SRC.poison;
    const pc = (n: number) => `${Math.round((100 * n) / Math.max(1, sum))}%`;
    console.log(
      cls,
      `SOURCES tiles ${pc(SRC.tiles)} echo ${pc(SRC.echo)} skills ${pc(SRC.skills)}`,
      `riposte ${pc(SRC.riposte)} poison ${pc(SRC.poison)}`,
      `frenzy ${pc((SRC.frenzyMoves * sum) / Math.max(1, SRC.moves))} of moves`,
    );
  }
  if (process.env.STATS)
    console.log(
      cls,
      `moves/run ${Math.round(MOVES.total / RUNS)}`,
      `moves/fight on floors 20+ ${(MOVES.late / Math.max(1, MOVES.lateFights)).toFixed(1)}`,
      `biggest move ${MOVES.maxHit}`,
    );
}
