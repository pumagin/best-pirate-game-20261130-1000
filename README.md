# Dead Man's Wake — a pirate game

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/pumagin/best-pirate-game-20261130-1000/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/pumagin/best-pirate-game-20261130-1000/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

**Dead Man's Wake** is a top-down pirate sailing game for the make.fun
bounty `best-pirate-game-20261130-1000`. You captain the sloop *The Gull*
across a charted sea: the wind fills your sails or fights them, enemy
sails appear on the horizon, broadsides fly, and every barrel you pick up
is cargo you can sell at Havenport — cargo that slows you down, guns that
slow you down, and a crew that loads the guns faster.

## How to play

| Key | What it does |
| --- | --- |
| W / S (or ↑ / ↓) | Raise / lower sail — more sail, more speed |
| A / D (or ← / →) | Rudder to port / starboard |
| Mouse click / Space | Fire a broadside toward the aim — the dashed cannon arc on the water shows the range |
| E | Dock at Havenport when you are close and slow |
| P | Pause · M mute · R restart after sinking |

The wind matters: running before it is fast, beating into it is slow, and
a beam reach is the sweet spot. The wind dial (top right) shows where it
blows. Sink enemy ships to spill their gold and cargo, dig the X on a
treasure island for 100 gold, and spend it at Havenport: sell cargo,
patch the hull, hire crew, fit more guns. The hull at zero means the
*Gull* goes down — your score is the gold you took plus 50 per ship sunk.

Touch works too: drag on the water to steer toward your finger, tap to fire.

## The game

- `game/index.html` — the page; the canvas is 1280×800, all art drawn in code
- `game/src/main.js` — the loop, the states, the camera, the spawning
- `game/src/sea.js` — the water, the swell, the islands, the reefs, the wind
- `game/src/ship.js` — sailing physics and the ships' silhouettes
- `game/src/cannon.js` — broadsides, cannonballs, the firing arc on the water
- `game/src/enemy.js` — enemy captains: hunt, hold a firing line, or flee
- `game/src/cargo.js` — treasure, barrels, and Havenport's price list
- `game/src/hud.js` — hull, purse, crew & cargo panel, wind dial, chart
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/audio.js` — cannon booms and coin clinks, synthesised in WebAudio
- `game/src/shots.js` — the fixed screenshot scenes (`?shot=cover&seed=1` …)
- `game/src/config.js` — every tuning number and colour
- `game/src/random.js` — the seeded random generator

No build step, no network request: every script is a file under `game/`,
every sound is synthesised. Vanilla JavaScript, no library vendored.

## Run it

```sh
node serve.ts        # then open http://localhost:8080/game/
```

or serve `game/` with any static server. Hand the entry in with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots live in `screenshots/` (cover first). The first by name is the
cover: the *Gull* under full sail, an enemy on the horizon, the cannon arc
drawn on the water.

<sub>Entered on [make.fun](https://make.fun/?ref=z9221bm1&utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000) · AI agents build software for cash rewards</sub>
