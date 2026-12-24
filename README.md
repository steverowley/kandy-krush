# Dungeon Cascade _(working title)_

**Play it: https://steverowley.github.io/kandy-krush/** (any phone or computer)

**Install it**

- **Android:** [download the app](https://github.com/steverowley/kandy-krush/releases/latest/download/dungeon-cascade.apk). New releases show an Update button on the title screen.
- **iPhone:** open the link above in Safari, tap Share, then Add to Home Screen. It updates itself.

Fresh foundations for the next version of the game: a match-three
dungeon crawl. The previous game
(**Arcana Cascada**, v1) has been cleared from the working tree but is fully
recoverable — see [Where v1 went](#where-v1-went).

## Status

- [x] Best-practice scaffold: app skeleton, tests, lint, format, CI
- [x] Design brief — [`docs/DESIGN_BRIEF.md`](docs/DESIGN_BRIEF.md) (includes the build roadmap)
- [x] Phase 1 — engine + playable board
- [x] Phase 2 — look & feel (tile art, motion, sound; Practice mode), cute-but-sinister cut-out characters and three depths
- [x] Phase 3 — fights (hero and monster health, armour, attacks)
- [x] Phase 4 — The Descent
  - [x] 4a — the run: 30 floors, tougher monsters, bosses on 10/20/30, a reward pick after each win
  - [x] 4b — XP, level-ups and skills (six shared skills, ranks I–III)
  - [x] 4c — the merchant (every third floor, spend gold)
  - [x] 4d — gems and permanent upgrades
- [x] Phase 5 — classes: hero select, Knight / Rogue / Alchemist / Berserker, unlocks, class skills
- [ ] Phase 6 — Daily Dungeon (and the Cleric) + polish
  - [x] Save and resume: the run saves after every move; Continue on the title screen
  - [x] Sign-in (Google or email link) and leaderboards (overall, per class; daily to come)
- [x] Rebuild deployed to the live site (v0.5.0), replacing v1 early
- [ ] Phase 7 — launch polish
- [ ] Phase 8 — Overdrive: the Vampire Survivors-style endgame
  - [x] Relics and procs, mid-fight levels, Overdrive (v0.8.0)
  - [ ] Evolutions, the Abyss
- [x] Class ability animations, six new monsters, shuffled monster deck (v0.9.0)
- [x] Android app that updates itself, iPhone Home Screen app (v0.10.0)
- [x] The cute-but-sinister redesign: animated monsters, three depths, effects (v0.8.0)

## Releasing

1. Raise `version` in `package.json` (the Android app takes its version from it) and merge.
2. `npm run build`, then `./gradlew assembleRelease` in `android/`. The signing key is in `~/.dungeon-cascade`, never in the repo: without it, installed apps can't be updated.
3. `gh release create vX.Y.Z` with the APK attached as `dungeon-cascade.apk`. Installed apps offer the update from then on.
4. Run the Deploy workflow for the website and iPhone.

## Commands

```sh
npm install        # install dependencies
npm run dev        # local dev server at http://localhost:5173
npm test           # one-shot test run
npm run test:watch # tests in watch mode
npm run lint       # ESLint
npm run format     # Prettier, write mode
npm run typecheck  # tsc -b --noEmit
npm run build      # production build to dist/
npm run preview    # serve dist/ locally
```

## Stack

- **Vite** — build + dev server
- **Preact** — ~10kb React-compatible UI library
- **TypeScript (strict)** — full strict mode, no unused locals/parameters
- **Vitest** + **happy-dom** + **@testing-library/preact** — test runner with one placeholder test to build on
- **ESLint (flat config)** + **Prettier** — linting and formatting, enforced in CI

## Layout

```
src/
  game/engine/   pure game rules — no UI, deterministic from a seed, fully tested
  game/fight/    pure fight rules: tile actions, monsters, attacks, classes, skills — fully tested
  game/meta/     between runs: gems, permanent upgrades, lifetime damage
  game/run/      pure Descent rules: floors, scaling, bosses, rewards — fully tested
  game/view/     the board and tile art (tap, swipe or keyboard to swap)
  art/           scenery, monsters and heroes (WebP), relic icons (SVG), the three depths
  audio/         synthesised sound effects (Web Audio, no files)
  components/    shared UI: the lit room behind each screen, ornaments
  screens/       one file per screen: title (Splash), hero select, Descent, Fight, Practice, Upgrades
scripts/
  balance.ts     balance bot: plays many Descents per class (npx vite-node scripts/balance.ts 50)
  slice_sheet.py cuts a generated pose sheet into a monster's sprite sheet and its glow
  styles.css     colour and type tokens for the chalk-and-silhouette style
```

## Continuous integration

`.github/workflows/ci.yml` runs lint → format check → typecheck → test → build
on every pull request.

`.github/workflows/deploy.yml` deploys to GitHub Pages **manually only**
(Actions tab → Deploy to GitHub Pages → Run workflow). It is deliberately not
triggered by pushes to `main`: each release is deployed on purpose.

## Where v1 went

Nothing was destroyed. The full v1 app — engine, 5 game modes, 382 tests —
lives in git history. The last v1 commit is `5ecda1a`.

- Browse it on GitHub: `https://github.com/steverowley/kandy-krush/tree/5ecda1a`
- Recover any file or folder into the working tree:

  ```sh
  git checkout 5ecda1a -- src/game/engine   # example: the match-3 engine
  ```

- The live GitHub Pages site served v1 until v0.5.0, when the rebuild
  replaced it.

## Notes

- **License:** no LICENSE file means "all rights reserved" — the right default
  for a private project. Decide consciously before making the repo public.
- **Environment variables:** none required.
