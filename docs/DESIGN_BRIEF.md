# Design Brief — Arcana Cascada

This document is the spec everything else gets built from. Unmarked lines
are decisions; anything marked _(proposal)_ is open to change.

## Why rebuild

v1 wasn't abandoned because the design was wrong — the core idea stays. It's
being rebuilt from clean foundations because the tools available to build it
are now much better. Goal: **the same game, made properly** — tighter code,
better feel, better art, fewer rough edges.

## The pitch

A fortune-teller's match-three roguelite. Every move is a card turned; every
cascade is the reading coming true.

## The player fantasy

The player is the **reader at the table** — a fortune-teller in a candlelit
parlour, turning cards for strangers. Five minutes of play should feel
mysterious, a little theatrical, and rewarding: small rituals, big reveals.

_(proposal)_ The mood is "carnival mystic" rather than "horror": wonder and
showmanship, not dread.

## Core loop

**Match-three + roguelite, in the spirit of deck-building score-chasers.**

1. **Match.** Swap tiles to match three or more of a suit (cups, wands,
   swords, pentacles). Match-4 plants a special tile; match-5+ plants a wild.
   Cascades chain.
2. **Score as Chips × Mult.** Cleared tiles earn chips; match size and
   cascade depth build the multiplier. The big number reveal at the end of
   each move is the payoff moment.
3. **Beat the chamber.** Each chamber has a score target and a move budget.
   Some are bosses with a rule twist.
4. **Visit the Parlour (shop).** Spend coins on **Major Arcana** (passive
   rule-benders that stack into builds) and **Minor Arcana** (one-shot
   consumables), plus vouchers and rerolls.
5. **Go deeper.** Targets climb. A run ends in victory or permanent loss;
   unlocks carry across runs.

The "one more go" pull: discovering combinations of Arcana that break the
scoring wide open.

## Look & feel

Occult and fortune-telling throughout. Reference points:

- Tarot decks (Major and Minor Arcana), suit symbols, card frames
- Fortune-teller's parlour: crystal ball, candles, velvet cloth, incense smoke
- Astrology and esoterica: moons, stars, zodiac, sigils, palmistry hands
- Vintage carnival and sideshow signage for headlines

_(proposal)_ Keep v1's look as the starting point: deep green / near-black
backdrop, bone-cream cardstock, gold foil accents, heavy serif headlines with
a cursive flourish.

**Must NOT look like:** gore or horror, Halloween costume-shop kitsch, or a
generic candy match-three. All art and names are original — inspired by the
genre, not copied from any existing game.

## Structure

All four v1 modes stay:

- **Free Reading** — endless, relaxed practice. No target, no budget.
- **The Spread** — hand-made chapters themed on the Major Arcana, with
  objectives and up to three stars each.
- **Daily Draw** — one shared seeded puzzle per day (the daily hook).
- **The Querent's Path** — the full roguelite run: pick a class, walk the
  chambers, shop in the Parlour, face bosses, reach The World.

## What changes from v1

- **Stays:** the name, theme, match-three + roguelite design and all four
  modes.
- **Changes:** the build quality. Rebuilt from scratch on the new scaffold,
  with v1 used as a reference rather than copied wholesale.

## Deliberately out of scope

- _(proposal)_ Online accounts, leaderboards, multiplayer, payments or ads.

## Build roadmap

Each phase is one or more pull requests, and the game is playable from the
end of phase 1 onward. The live site keeps serving v1 until phase 6.

1. **Engine + board.** Match-three rules, cascades, special tiles, Chips ×
   Mult scoring, seeded randomness — fully tested. A playable board in
   Free Reading.
2. **Look & feel.** Visual system, tarot card component, tile art, motion,
   sound.
3. **The Querent's Path.** Chambers, targets, bosses, Parlour shop, Major
   and Minor Arcana, coins, classes, unlocks.
4. **The Spread + Daily Draw.** Hand-made chapters with stars; daily seed.
5. **Polish.** Tutorial, settings, save/resume, accessibility, offline
   install.
6. **Launch.** Replace v1 on the live site.

## Open questions

- Which v1 Arcana and bosses are worth keeping, and which need rethinking?
