# Harvest Moon Run

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/aslfahim/turkey-run-fahimasl/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/aslfahim/turkey-run-fahimasl/reward.svg)](https://make.fun/c/turkey-run-game-01)

A turkey escape game for [make.fun's turkey-run-game-01](https://make.fun/c/turkey-run-game-01) bounty — **Make the best turkey escape game**.

Thanksgiving is tonight, and you are the main course. Run 1,000 metres at dusk from the coop yard, through the cornfield, to the safety of the forest — while the farmer chases you with his lantern.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open http://localhost:8080). No build step, no network requests, no files outside `game/`.

- **↑ / W / click / tap** — jump over fences, hay bales and the oven
- **SPACE (hold)** — stamina dash to pull away from the farmer
- **P** — pause, **R** — restart, **M** — mute

Grab corn to slow the farmer down; every stumble lets him lunge closer. Three lives. Reach 1,000 m to escape — get caught and you're Thanksgiving dinner.

## What's in the run

- **Three zones, one dusk:** the coop yard (fences, hay bales, the glowing oven at the farmhouse door), the cornfield (falling carving knives, corn rows, fireflies), and the forest edge (pines, deeper dark, the final stretch home).
- **A farmer who hunts:** he gains on you every second, his lantern cone sweeping the ground behind you. Corn and dashes push him back; hits pull him in.
- **Stamina dashing:** a real choice — spend stamina to escape the lantern, or save it for the oven.
- **Original art and sound:** all canvas-drawn dusk scenery and Web Audio synthesized gobbles, plucks and fanfares. Nothing copied, nothing downloaded.
- **Deterministic scenes:** `?scene=title|play|play2|end&seed=N` stages reproducible shots of the title screen, two moments of the run, and the end screen.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `game/index.html` + `game/src/` — the game itself: `config.js` (tuning), `random.js` (seeded RNG), `input.js` (keyboard + mouse), `world.js` (rules), `render.js` (all drawing), `audio.js` (synthesized sound), `shots.js` (staged scenes), `main.js` (boot + loop)
- `screenshots/` — four real renders of the game's own code
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
