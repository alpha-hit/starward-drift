# Starward Drift — Veil of Aora Survey

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/alpha-hit/starward-drift/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/alpha-hit/starward-drift/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

An original space exploration game for the make.fun "best space exploration
game" bounty. It plays offline in a desktop browser from static files —
no build step, no network requests, no libraries.

## The game

You pilot the survey ship **Lumen Kestrel** through the Veil of Aora, a
4200×3000 chart of nine places: a restless star, green / ocean / volcanic /
ice / desert worlds, the Haven Dock station, a shattered asteroid ring, a
repeating anomaly, and the Umbral Gate.

- **Thrust and drift** — the ship keeps the velocity she is given; flying
  well is flying gently.
- **Fuel is the route** — thrust and boost burn fuel, sunlight near Aora
  Prime recharges it, volcanic vents and cryo-ice can be skimmed, and
  Haven Dock refuels and repairs.
- **Scan to discover** — press E in range of a site to log its discovery.
  Each discovery changes the next move: canopy carvings point to an ocean
  song, the song ends at a cold echo, the echo wakes the Gate. A banner
  marks the moment every find lands.
- **Survey caches** — twelve drifting canisters off the direct routes pay
  data and fuel to pilots who explore instead of beelining, and the
  Shattered Ring itself can be skimmed for fuel at a hull-risk price.
- **Survey feats** — six named milestones (First Light, Cartographer,
  Cache Hunter, Deep Drift, Star-Skimmer, Gate Opener) honour a thorough
  voyage on the victory screen; the HUD tracks caches and feats as counts,
  so progress is always a number, never a guess.
- **Three Veil Keys** open the Umbral Gate and win the survey. Hull damage,
  asteroid impacts, solar flares, and stranding all end it.
- The **discovery log** (right rail) records everything found; the HUD
  tracks fuel, hull, data, keys and the survey score; the Veil Chart
  minimap shows the whole system.

Controls: WASD / arrows thrust · Shift boost · E or Space scan · P pause ·
Enter start / restart. Mouse click also starts.

## Layout

- `main.ts` — the hand-in program (Node 22, standard library only): copies
  `game/` and `screenshots/` to the output directory and writes
  `dossier.json` with the vendored library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/` — the playable game: `index.html` plus ES modules in `game/src/`,
  one clear job each: `config` (tuning), `random` (seeded RNG), `starmap`
  (the system and its discoveries), `world` (physics, fuel, scanning,
  hazards, win/loss), `input`, `audio` (synthesised WebAudio tones),
  `render` (canvas, HUD, log, minimap), `shots` (screenshot scenes),
  `main` (the loop).
- `screenshots/` — four real renders of the game (cover, survey, gate,
  victory), staged deterministically with `?shot=…&seed=…`.
- `serve.ts` — a tiny local server for play-testing: `node serve.ts`.

## Play locally

```
node serve.ts            # http://localhost:8090
```

## Hand in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

License: MIT (see `LICENSE`).
