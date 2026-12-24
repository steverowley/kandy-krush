# Design Brief — Dungeon Cascade _(working title)_

This document is the spec everything else gets built from. Unmarked lines
are decisions; anything marked _(proposal)_ is open to change.

## Why rebuild

v1 wasn't abandoned because the design was wrong — its roguelike dungeon
run was the part worth keeping. It's being rebuilt from clean foundations
because the tools available to build it are now much better. Goal: **the
best idea from v1, made properly** — tighter code, better feel, better
art, fewer rough edges.

## The pitch

A match-three dungeon crawl. Every swap is a blow struck; every cascade
is a flurry of steel. Go down floor by floor, fight what lives there, and
see how deep you can get.

## The player fantasy

The player is **an adventurer going down into the dark** with a sword, a
shield and not enough potions. Five minutes of play should feel tense and
rewarding: a close fight, a lucky cascade that turns it, loot to choose,
then the stairs down.

The mood is **torchlit dread**: cold stone, warm flame, danger just
outside the light — exciting, not grim.

## Core loop

1. **Match to act.** Swap tiles to match three or more. Each tile type is
   an action:
   - **Swords** deal damage to the monster.
   - **Shields** add armour, which soaks up the next hits.
   - **Potions** heal the hero.
   - **Coins** are gold for the merchant.

   Match-4 plants a **bomb** (clears its row and column); match-5+ plants
   a **wild**. Cascades chain, and deeper waves hit harder (the existing
   Chips × Mult maths becomes the damage multiplier).

2. **The monster fights back.** It attacks every few moves; a countdown
   above it shows when. Armour absorbs that attack first, then health —
   and any armour left over breaks, so shields are timed for the next
   hit rather than stockpiled.
3. **Clear the floor.** Kill the monster, earn experience (XP) and take
   the stairs down. Floors 10, 20 and 30 are bosses with a rule twist.
4. **Choose loot.** After each floor, pick 1 of 3 rewards (stat boosts,
   tile upgrades, relics that combine into builds). Every few floors a
   **merchant** sells gear for gold.
5. **Level up.** Enough XP raises the hero's level. **Every level-up
   offers a choice of 3: learn a new skill, or upgrade one you already
   have** (skills have ranks I–III). Levels reset each run.
6. **Go deeper.** The hero's health carries from floor to floor; at zero
   the run ends. Gems earned on every run buy permanent upgrades and
   unlock new classes.

The "one more go" pull: finding skill and relic combinations that turn a
weak hero into an unstoppable one — and unlocking the next class to try.

## Classes and skills

Each run starts by **picking a class**. One class is open from the start;
the rest are **unlocked** by playing.

- **A class sets:** starting health and armour, a bonus on one tile type,
  one starting skill, and its own pool of skills to learn when levelling
  up (plus a shared pool any class can draw from).
- **Skills** are either **active** — charged by matching tiles, then
  tapped to fire — or **passive**, always on. Each has three ranks; an
  upgrade makes it stronger or adds a twist.
- **Level-ups vs loot:** levelling grows the hero's skills; floor loot and
  the merchant give items and relics. Two separate ways to build.

### The roster (built in phase 5)

| Class         | Health | Tile bonus        | Starting skill | Unlock                      |
| ------------- | ------ | ----------------- | -------------- | --------------------------- |
| **Knight**    | 44     | Shields give +50% | Shield Bash    | Open from the start         |
| **Rogue**     | 38     | Coins give +50%   | Backstab       | Reach floor 5               |
| **Alchemist** | 38     | Potions give +50% | Firebomb       | Beat the first boss         |
| **Berserker** | 28     | Swords give +50%  | Rage           | Deal 10,000 damage in total |
| **Cleric**    | –      | Wild gems heal    | Sanctuary      | Win a Daily Dungeon         |

The Knight also starts every fight with 5 armour. The Cleric arrives in
phase 6 with the Daily Dungeon that unlocks it. The Berserker's unlock
was raised from 1,000 to 10,000 damage: a single run deals far more
than 1,000, so it would have unlocked on the first go. Progress towards
each locked class is shown on the hero select screen.

Each class has two skills of its own. It starts with the first at
rank I; only it is offered the second (and upgrades of both).

| Class     | Skill        | Type    | Charge     | Rank I → III                                                                                                            |
| --------- | ------------ | ------- | ---------- | ----------------------------------------------------------------------------------------------------------------------- |
| Knight    | Shield Bash  | Active  | 8 shields  | Hit for 3× → 5× your armour, plus 6% → 12% of max health                                                                |
| Knight    | Riposte      | Passive | –          | When armour blocks a hit: strike back for 1× → 2× what it took, heal 25% → 75% of it, keep 25% → 75% of the armour left |
| Rogue     | Backstab     | Active  | 15 coins   | Your next move's swords hit 2× → 3× as hard                                                                             |
| Rogue     | Poison       | Passive | –          | The monster loses 1% → 2% of its max health after every move                                                            |
| Alchemist | Firebomb     | Active  | 14 potions | Tap a tile: it becomes a bomb, and burn 4% → 12% of max health                                                          |
| Alchemist | Volatile Mix | Passive | –          | Every bomb that goes off deals 4 → 12 more damage                                                                       |
| Berserker | Rage         | Passive | –          | Swords +10% → +30% for each quarter of health missing                                                                   |
| Berserker | Bloodlust    | Passive | –          | Heal 8% → 16% of the damage you deal                                                                                    |

Balance bot, 100 runs a class, with every class taking its own skills
first: the Knight, Rogue and Alchemist clear the Descent about 75% of
the time and the Berserker about 71% (a hero with no class at all: 71%).

The Knight was at 51% when first built. The bot's damage figures showed
why: Riposte already did a quarter of his damage, but he had no way to
heal, while every other class does (potions, Bloodlust, or gold for the
merchant's potions). So Shield Bash now grows with the monster's size,
and Riposte heals and keeps some armour between hits.

### Shared skills (built in phase 4b)

Every hero can learn these. (Shield Bash started here and became the
Knight's own in phase 5.) Active skills charge from one tile type and
are tapped to fire; firing doesn't use a move, and charge carries
between floors.

| Skill       | Type    | Charge     | Rank I → III                               |
| ----------- | ------- | ---------- | ------------------------------------------ |
| Fireball    | Active  | 15 swords  | Burn 15% → 30% of the monster's max health |
| Mend        | Active  | 24 potions | Heal 15% → 30% of max health               |
| Smoke Bomb  | Active  | 18 coins   | Delay the next attack by 1 → 3 moves       |
| Thick Skin  | Passive | —          | Start every fight with 4 → 12 more armour  |
| Second Wind | Passive | —          | Heal 4 → 10 after every floor              |

Tuned with a bot that only judges what a player can see: with every
skill available it averages floor 18, and about 1 run in 20 clears all
30 floors — room left for the merchant and gems.

### The merchant (built in phase 4c)

After floors 3, 6, 9… 27 the merchant offers four of these. **One
purchase per visit** (the Rogue gets two); prices are base + per-floor ×
floor.

| Ware                             | Effect                              | Price          |
| -------------------------------- | ----------------------------------- | -------------- |
| Health potion                    | Heal 40% of your health             | 30 + 3 × floor |
| Iron plating                     | +15 max health, heal 15             | 60 + 5 × floor |
| Whetstone / Bulwark / Herb pouch | +1 power for swords/shields/potions | 80 + 6 × floor |
| Skill tonic                      | Fully charge your active skills     | 25 + 2 × floor |

With every skill and sensible shopping (about 1.5 buys a visit), the
balance bot averages floor 21 and clears the Descent in roughly 1 run
in 3 — revisit prices after playtesting.

### Gems and upgrades (built in phase 4d)

Every run ends with gems, won or lost: 1 per floor cleared, 5 per boss
beaten and 20 more for clearing the Descent. Gems are kept on the
device and spent between runs on upgrades every later run starts with.

| Upgrade        | Per level              | Levels | Gem costs          |
| -------------- | ---------------------- | ------ | ------------------ |
| Vitality       | +5 starting max health | 5      | 10, 20, 30, 40, 50 |
| Heirloom purse | +40 starting gold      | 3      | 15, 30, 45         |
| Scholar        | +20% XP                | 3      | 25, 50, 75         |
| Keen edge      | +1 power for swords    | 2      | 40, 80             |

Everything costs 510 gems — roughly 20–25 average runs.

## Look & feel

**Cute first, sinister second.** Inspired by the feel of Cult of the Lamb:
adorable, chunky creatures doing something occult, with a straight face.
Original characters and marks only; never copy its designs. The style grew
from the chalk-and-silhouette icons, which are still the tiles.

- **Characters:** flat paper cut-outs. Oversized head, tiny body, big round
  red eyes, thick wobbly near-black outline, flat bone cream with one red
  accent. Each has a joke (the Skeleton fights in a cooking pot, with a spoon).
- **Never:** engraving, hatching, texture, gradients or realistic detail. A
  gritty linocut version was tried and dropped: it lost the charm.
- **Colour:** charcoal page (`#1a1a1a`), panels (`#222222`), cream
  (`#f0e6d2`), grey frames (`#555555`), red (`#e03a3a`) for danger, accents
  and the main button. Tiles: swords red, shields teal, potions green, coins
  orange, wild purple.
- **Tiles and ornaments:** cream silhouettes in thin diamond frames with
  chalked ticks and crosses, drawn in code.
- **The room:** quiet, flat charcoal shapes, always darker than the
  characters. The fire changes with depth: red in the Cellars, teal in the
  Flooded Crypts, amber in the Bone Halls. It dims as you go deeper or get
  hurt, flares on long chains and blazes in Overdrive.
- **Monsters act:** 16 poses each, swapped like stop-motion. Three attacks and
  three flinches picked at random (never the same twice running), a dazed pose
  after heavy hits, and their own moves for Swarm, Curse, Divide, Regenerate,
  Bone Ward and Enrage. When an attack is one move away they hold its wind-up,
  and damage shows on the strike pose. Every boss has its own figure. Never
  cover a face with text. Order and timing: `src/art/clips.ts`.
- **Class abilities:** each has its own prop and motion, and its damage shows
  when it lands (`src/art/HeroFx.tsx`). Shield Bash slams a giant shield up
  into the monster; Riposte answers with a sword; Backstab puts the lights out
  and gilds every sword tile, then three daggers strike; Poison is a skull of
  bubbles and a steady drip; Firebomb is a lobbed flask; Volatile Mix sets
  bombs off again in three colours; Rage swings an axe and sets the hero's bar
  alight, higher as health falls; Bloodlust flies back as red drops.
- **Effects:** flat, chunky marks in ink, cream and red (slashes, teeth, claws,
  bursts, chalk hexes). Bloom only on things that glow: eyes, fire, bombs,
  wilds, clearing tiles. It never hides a face or a tile.
- **Title:** the doorway's eyes are drawn in code (`Doorway.tsx`), so they
  blink like eyelids, not like a light switching off.
- **Type:** Alegreya for titles, numbers and buttons; Fira Sans for the rest.
- **Buttons:** rough brush strokes, red for the main action, black for the rest.
- **One screen:** a fight never scrolls, down to an iPhone SE.

Characters, the room and the arch were made with Higgsfield (GPT Image 2.5).
For new ones, pass the original icons and the Rat King as style references. For
pose sheets, pass only that creature's own picture (another creature's sheet
leaks its body in), then run `scripts/slice_sheet.py`.

**Must NOT look like:** candy or pastel match-three, glossy 3D, gore or
realistic horror, neon arcade, or a direct copy of the reference game.

## Structure

- **The Descent** — the full run: pick a class, 30 floors, bosses on
  10/20/30, level-ups, loot, merchant, permanent upgrades.
- **Daily Dungeon** — one shared seeded dungeon per day (the daily hook).
- **Practice** — a calm board with no monster, for learning the tiles.
- **Leaderboards** _(built)_ — sign in (Google or an email link) only to
  post runs; playing never needs an account. Boards: overall, one per
  class, and daily. Ranked by deepest floor, then fewest moves.

## Who lives where (built)

Ordinary floors are dealt like a shuffled deck: everyone at a depth turns up
once before anyone comes back, and never twice running (`residentOf`).

| Depth              | Residents                                                                 |
| ------------------ | ------------------------------------------------------------------------- |
| The Cellars        | Cellar Rat, Cave Bat, Grave Slime, Skeleton, Barrel Mimic, Candle Acolyte |
| The Flooded Crypts | Drowned Angler, Crypt Toad, Grave Slime, Cave Bat, Skeleton               |
| The Bone Halls     | Bone Hound, Plague Crow, Skeleton, Barrel Mimic, Candle Acolyte           |

## Bosses and elites (built)

Bosses guard floors 10, 20 and 30, each with two abilities. Elites (a
tougher monster with a crown and one random ability, double XP) guard
floors 5, 15 and 25. Abilities are listed under the monster's name.

| Monster    | Abilities                                                                         |
| ---------- | --------------------------------------------------------------------------------- |
| Rat King   | Swarm (bites twice, 60% each), Regenerate (2% a move)                             |
| Elder Ooze | Divide (at half health: heals 25%, attacks a move sooner), Regenerate             |
| Bone Lord  | Bone Ward (at half health: a ward soaking 20%), Enrage (×1.5 below 30%)           |
| Elites     | One of Swarm, Curse (attacks drain 4 skill charge), Regenerate, Enrage, Bone Ward |

Shield Bash spends the armour it uses, so armour can't be stacked into
one-shots.

## Difficulty (v0.11.0)

Power is meant to feel broken; safety isn't. Damage has no ceiling, but
staying alive does, so the deep floors are won by timing and not by chains
alone:

- **Recovery:** one move heals at most 15% of max health and adds at most
  15% as armour, however long the chain. Armour stops at max health. The
  Knight gains and carries half as much again.
- **No single surprise:** one attack takes at most 75% of max health.
- **Skills:** one move can only half-charge a skill. Smoke Bomb works once on
  each attack (late chains used to recharge it every move, so monsters never
  attacked at all: without it, every class's clear rate was 0%).
- **Tiers:** each relic multiplies the hero's damage by 3 to 5, so monsters
  step up after floors 5, 10, 15, 20 and 25 (`TIERS` in `run.ts`).

Balance bot, 150 runs a class: Knight 42%, Rogue 40%, Alchemist 45%,
Berserker 39%. With every gem upgrade bought (80 runs): 56% to 64%. Before,
the same bot had the Rogue at 70% and the Knight at 13%. Ordinary fights
last about 5 to 12 moves on average, and bosses up to about 30.

## The endgame: Overdrive (part 1 built)

The late game should feel like Vampire Survivors: by floor 25 the board
is a storm of procs, chains and explosions the player set in motion and
can barely follow. The match-three board stays the input; what changes
is how much each move sets off.

**Levelling, mid-fight.** Every tile matched (or struck by a relic) is a
point of XP, so levels come often: 25 XP for level 2, then 16 more each
level. Each level pauses the fight for a pick of three skills or class
upgrades and adds 4 max health. Levels earned on a fight's last move are
picked between floors.

**1. Relics with procs (built).** Every elite and boss offers a pick of
three relics, before the usual rewards. They're meant to feel broken:

| Relic        | Trigger            | Effect                                             |
| ------------ | ------------------ | -------------------------------------------------- |
| Storm Rod    | Match of 4+        | Lightning strikes 5 random tiles, every time       |
| Ember Ring   | Every cascade wave | 40% chance 2 tiles burst into flame                |
| Echo Stone   | Chain of 3+ waves  | The whole move's damage strikes again              |
| Gilded Fang  | Coin match         | 50% chance 2 tiles turn wild                       |
| Grave Bell   | Monster below 25%  | Every sword on the board strikes, after every move |
| Mirror Shard | Bomb goes off      | 60% chance another bomb goes off somewhere         |

Struck tiles act as if matched (they heal, armour, pay and charge
skills), then the board cascades, which can set off more relics: that
feedback loop is the Vampire Survivors feeling. Up to 20 relic effects
per move (40 in a frenzy). A wave's chain bonus stops growing at ×3, so
long chains add hits rather than multiplying them.

**The dungeon snowballs too.** After every relic, monster health and
damage take a step up (see Difficulty), so only a build that has started chaining keeps
up. Skills that hit for a share of a monster's health (Fireball, Shield
Bash, Firebomb, Poison) use its health before that step.

**2. Evolutions.** A rank III skill plus the matching relic evolves into
something much bigger, shown with a full-screen moment:

- Fireball III + Ember Ring → **Meteor Storm**: every fireball also
  rains 6 meteors on random tiles.
- Shield Bash III + Storm Rod → **Thunder Aegis**: bashing chains
  lightning through every shield tile.
- Backstab III + Gilded Fang → **Midas Edge**: primed swords turn the
  coins they touch into wilds.
- Firebomb III + Mirror Shard → **Cluster Charge**: the planted bomb
  splits into four.
- Rage III + Grave Bell → **Bloodstorm**: below half health, every
  sword match echoes twice.

**3. Overdrive (built).** Chains (6 a wave) and relic effects (5 each)
fill the Overdrive meter. When it's full, the next three moves are a
frenzy: relic chances double, tiles hit twice as hard, the board burns.

**4. The Abyss.** After floor 30, an endless descent with no cap.
Monsters scale forever and relic slots keep opening. It gets its own
leaderboard: deepest Abyss floor.

**5. Making it read (built).** Lightning bolts, fire bursts, bomb
crosses and tolling swords drawn over the board as each relic goes off;
a big "×7 chain" counter; screen shake that grows with the chain; the
fight log names each relic. "Reduce motion" calms it all.

**Still to build:** evolutions (2), the Abyss (4).

## What changes from the earlier rebuild

- **Stays:** the engine — board, matching, cascades, bombs and wilds,
  scoring maths, seeded randomness, sound.
- **Changes:** the theme (tarot → dungeon crawl), the art direction and
  the mode list. The tarot work (Death card, engraved tiles) stays in the
  git history.

## Deliberately out of scope

- _(proposal)_ Multiplayer, payments or ads.

## Build roadmap

Each phase is one or more pull requests, and the game is playable from the
end of phase 1 onward. The rebuild replaced v1 on the live site at v0.5.0.

1. **Engine + board.** _(done)_ Match-three rules, cascades, special
   tiles, scoring, seeded randomness — fully tested.
2. **Look & feel.** _(done)_ Dungeon visual system, tile art, title screen, motion,
   sound. Practice mode playable.
3. **Fights.** _(done)_ Hero and monster health, armour, attack
   countdowns, tile actions, four first-floor monsters, a single fight
   won or lost.
4. **The Descent.** In four steps:
   - 4a _(done)_ — the run: 30 floors that get tougher (steadily at
     first, faster deeper down), bosses on 10/20/30 (Rat King, Elder
     Ooze, Bone Lord), a pick-one-of-three reward after each win,
     deepest floor remembered.
   - 4b _(done)_ — XP (bosses give triple), +4 max health per level, and
     a choice of three skills to learn or upgrade on every level-up.
     The shared skill pool is below; classes add their own in phase 5.
   - 4c _(done)_ — the merchant: after every third floor, four wares
     for gold, priced by depth (see below).
   - 4d _(done)_ — gems after every run, spent between runs on
     permanent upgrades (see below).
5. **Classes.** _(done)_ Hero select, four classes (Knight, Rogue,
   Alchemist, Berserker), unlocks and each class's own skills.
6. **Daily Dungeon + polish.** The Cleric, daily seed, tutorial, settings,
   save/resume _(done)_, accessibility, offline install. Sign-in and
   leaderboards _(done)_.
7. **Launch.** _(went live early, at v0.5.0)_ Final polish and announce.
8. **Overdrive.** The endgame above: relics and procs, evolutions,
   Overdrive, the Abyss.

## Open questions

- The final name (owner is gathering references).
- Which v1 roguelike upgrades, relics and bosses are worth bringing back.
