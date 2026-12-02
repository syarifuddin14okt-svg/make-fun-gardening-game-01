# Sunnypatch Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/syarifuddin14okt-svg/make-fun-gardening-game-01/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/syarifuddin14okt-svg/make-fun-gardening-game-01/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete 2D gardening game that plays offline in a desktop browser from static files.
You are the keeper of Sunnypatch, a little garden with three beds and four seasons in
three weeks. Till the soil, plant five original crops, water them, shoo the aphids,
harvest at the right moment and sell at the market. Earn 200 coins before Autumn ends
to win the Harvest Festival.

## How to play

- **1 — Hoe** — till grass into beds, pull weeds
- **2 — Watering can** — water a tilled bed (refill at the well, left of the garden)
- **3 — Basket** — harvest ripe crops
- **4–8 — Seeds** — pick a crop, click a tilled bed to plant it
- **Click a seed row** in the pouch to pick it · **click its +price button** to buy one
- **Space** — end the day (crops grow if watered, rain waters everything free)
- **M** — mute · **P** — pause · **R** — restart

## The rules that matter

- **Seasons change every 7 days.** A crop harvested in one of its favourite seasons
  pays +50%. Sunpetal loves Spring, Ember Pepper loves Summer, Cloudberry loves Autumn.
- **Water carries the day:** a crop only grows on a day its bed was watered. Dry beds
  make thirsty crops slip back a stage.
- **Rain waters every bed for free.** Weeds creep onto empty tilled beds — hoe them out.
- **Aphids nibble crops back a stage** if left alone for two days — click them to shoo.
- **Sell the harvest** from the basket panel (or the Sell Harvest button) to turn
  produce into coins. The goal counts coins on hand plus coins earned.

## Run it locally

```
node serve.ts            # serves game/ at http://localhost:8080
```

## Hand it in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored `vendor/makefun-game.ts` library.

## Layout

- `game/index.html` — the page; everything else is drawn on one canvas
- `game/src/config.js` — every tuning number in one place
- `game/src/random.js` — the seeded generator (one seed, one garden)
- `game/src/crops.js` — the five crops, their seasons and prices
- `game/src/world.js` — the garden: beds, soil, weather, seasons, the day ending
- `game/src/player.js` — what a click does with the tool in hand
- `game/src/render.js` — the painted garden, the calendar, the pouch and basket
- `game/src/audio.js` — every sound synthesized with Web Audio; no audio files
- `game/src/input.js` — mouse and keyboard
- `game/src/shots.js` — the four screenshot scenes, staged from real game state
- `game/src/main.js` — the loop, the screens, the ?shot= scenes
- `screenshots/` — four real renders of the game's own code
- `test-headless.mjs` — the headless play-test: plays the game, takes the screenshots,
  and checks the dossier reproduces byte for byte

## License

MIT — see `LICENSE`.
