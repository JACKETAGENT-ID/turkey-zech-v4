# Feather Fury — a turkey escape arena

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/JACKETAGENT-ID/turkey-zech-v4/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/JACKETAGENT-ID/turkey-zech-v4/reward.svg)](https://make.fun/c/turkey-run-game-01)

Thanksgiving is coming, and the farmer wants you for dinner. **Feather Fury** is a top-down arena survival game: a turkey trapped in a barnyard arena must survive 5 escalating waves of hazards — the farmer sweeping his net, the farm dog charging, oven vents blasting steam, and carving knives thrown from the cookhouse. Grab feed sacks to score, snatch golden corn for +500, and escape after wave 5.

## How to play

- **WASD / arrow keys** — run. Hold the mouse button to steer toward the pointer.
- **Space / click** — dash (short burst of speed + a sliver of invulnerability, 1.15s cooldown).
- **Enter** — start. **R** — restart after being caught or escaping. **M** — mute. **A** — watch the autopilot play.
- 3 lives. One hit from a net, a dog bite, a steam blast or a knife costs a life. Survive all 5 waves to escape.

## What makes it different

- **Four telegraphed hazards, not one**: every threat warns first (net ring, dog's red charge line, rattling vent, knife wind-up), so narrow escapes stay fair and skill-based.
- **Waves that escalate**: the farmer gets faster, the dog charges sooner, vents cycle quicker, knives come in pairs from wave 3.
- **Deterministic seeded runs**: every wave layout, vent cycle and knife throw comes from a seeded RNG (`?seed=`), so replays are exact. The autopilot (`?auto=1`) plays the same inputs a human has and can survive waves on its own.
- **Synthesized sound**: gobbles, barks, steam hisses and a wave horn, all built with WebAudio — zero audio files, zero network requests.

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.

## Layout

- `game/index.html` — canvas shell, no external assets
- `game/src/rng.js` — seeded RNG (mulberry32)
- `game/src/arena.js` — barnyard layout: fence, hay bales, oven vents, cookhouse
- `game/src/turkey.js` — the turkey: run + dash
- `game/src/hazards.js` — farmer, farm dog, steam vents, knives
- `game/src/pickups.js` — feed sacks + golden corn
- `game/src/autopilot.js` — self-play steering (flee + seek)
- `game/src/render.js` — all hand-drawn vector art + HUD + screens
- `game/src/game.js` — phases, waves, scoring, fixed-timestep loop
- `game/src/shots.js` — deterministic staged scenes for screenshots
- `game/src/audio.js` — synthesized WebAudio effects
- `game/src/input.js` — keyboard + mouse
- `game/src/main.js` — bootstrap

## License

MIT — see [LICENSE](LICENSE).
