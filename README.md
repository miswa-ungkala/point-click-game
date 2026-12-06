# The Clockmaker's Fox

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/miswa-ungkala/point-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/miswa-ungkala/point-click-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

Entry for the [make.fun bounty "Make the best point and click game"](https://make.fun/bounty/best-point-and-click-game-20261206-2000) ($100). Referral code: `sg70sg70`.

A tiny, complete, original point-and-click tale for the make.fun bounty
"Make the best point and click game" ($100). It plays in a desktop browser,
offline, with no install: serve `game/` and open `index.html`.

## The story

Mira, a clockmaker's apprentice, has two minutes to midnight — and the
Great Clock has stopped at 11:58. Her companion Pip, a clockwork fox with
a winding key on his back, knows the order: oil the gears first, then the
brass key. Oil them the wrong way round and the key snaps. Wind the clock
and the bell rings, the lanterns wake all over town, and midnight is saved.

## How to play

- **Click a glowing thing** to walk to it and use it. Hover any hotspot
  and the cursor names what will answer back.
- **Talk to Pip** — he remembers what you have already done, and his
  advice changes as the puzzle moves on.
- **Take the oil can** from the workbench and the **brass key** from its
  hook by the clock. They land in the inventory strip (bottom right).
- **Click an inventory item, then the clock**, to use it there.
  Oil first, key second — Pip warned you.
- **Pet Momo the cat**, peek out of the **window**, play the **music box**:
  small moments that remember you back.
- Keyboard: Tab cycles hotspots, Enter uses the focused one, 1/2 pick an
  inventory item, Esc closes a dialogue, R restarts.

## Why it wins

- **Complete in one screenshot**: a painted attic scene with a character,
  three (in fact eight) usable hotspots, a dialogue line, and an inventory
  strip holding two objects.
- **Puzzles from the story, not from combining everything**: the oil-then-key
  order is the fox's own warning, and the game answers a wrong order with a
  reason, not a shrug.
- **An NPC with a memory**: Pip's lines change after the oil, after the
  winding, and after the win — and he comments when you pet the cat.
- **Feel**: Mira walks at once when you click, the cursor always says what
  answers back, and nothing ever makes you wait.
- **Look**: one attic painted in vector, warm lamplight against blue
  moonlight, characters that read by silhouette — the fox's tall ears, the
  cat curled on the rug, the clock's round face as the focal point.
- **Structure**: the source is split into files with one job each
  (`config`, `story`, `world`, `render`, `input`, `sound`, `shots`, `main`),
  named for what they do; the art is drawn by the code itself, so the game
  is fully self-contained.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Or hand it in (the entry program, Node 22):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/` — the game itself: `index.html` + `src/*.js` (ES modules, no
  library, no network request).
- `game/src/shots.js` — the four screenshot scenes (`?shot=play|start|wind|ending`).
- `screenshots/` — 4 real renders of the game's own code (cover first).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `serve.ts` — a tiny static server for local play.
