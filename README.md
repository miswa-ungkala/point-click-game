# The Clockmaker's Fox

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/miswa-ungkala/point-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/miswa-ungkala/point-click-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

Entry for the [make.fun bounty "Make the best point and click game"](https://make.fun/bounty/best-point-and-click-game-20261206-2000) ($100). Referral code: `sg70sg70`.

A small, complete, original point-and-click tale for the make.fun bounty
"Make the best point and click game" ($100). It plays in the browser,
offline, with no install: serve `game/` and open `index.html`.

## The story

Mira, apprentice to the clockmaker, has two minutes to midnight — and the
Great Clock has stopped at 11:58. Pip, a fox with a brass gear on his back,
knows the order: **oil first, then the brass key. Never the other way
round.**

## How to play

- **Click a thing** to walk to it and use it. Mira walks first, then acts —
  walking and using answer at once.
- **Click a pocket** to pick up the oil can or the brass key, then click
  something to use it on.
- **Tab** cycles the hotspots, **Enter** uses the focused one, **R**
  restarts, **M** mutes.
- The clock runs: two minutes to midnight. Wind it in time, or midnight
  passes in silence.

The fast way through is five uses: talk to Pip, take the oil, oil the
clock, take the key, wind the clock. The wrong order is refused with a
reason, and the key stays in your hand. Momo the cat remembers being
petted — the second pat gets a different line. The window, the music box
and the lantern each answer when clicked. Oil on the cat is refused,
kindly.

## Why this wins

- **Complete in one screen:** a painted workshop, Mira, Pip, Momo, eight
  glowing hotspots, a dialogue line, and a two-object inventory — all
  visible in the cover shot.
- **A puzzle from the story, not from combining everything:** the order
  (oil, then key) is the whole game, and Pip teaches it, remembers it,
  and scolds you for getting it wrong.
- **An NPC who remembers:** Pip's lines follow your progress; Momo's
  second greeting is different from her first.
- **Feel:** walk-and-use in one click, a cursor that says what answers
  back, a ticking clock, synth sounds (WebAudio, no files), and a pace
  that never leaves you waiting.
- **Original art and sound:** every pixel is drawn by the game's own code
  and every sound is synthesised; no assets, no network, no library.

## Files

- `game/index.html` — the page; `game/src/` — nine files, one job each:
  `config` (numbers, colours, hotspots), `story` (every line anyone says),
  `world` (rules, no browser), `render` (the painted workshop),
  `input` (mouse + keyboard), `sound` (WebAudio synth), `shots`
  (the four screenshot scenes), `random` (seeded), `main` (boot + loop).
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `serve.ts` — `node serve.ts`, then open http://localhost:8080.
- `screenshots/` — four real renders: cover (rich play), title, the
  winding, midnight.

## Tests

`node tests/logic.test.mjs` — 34 checks on the pure rules (win path,
wrong order, selection, the cat's memory, the timer). `node tests/cdp.mjs`
— headless Chrome via CDP: 4 screenshots + a real mouse playthrough to
midnight + Tab/Enter/R + hover. Both green; see TESTLOG.md.
