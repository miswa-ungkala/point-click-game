# TESTLOG — The Clockmaker's Fox (point-click-game-3)

Built fresh in this session from the prose brief (no earlier version read,
opened or copied). Node 22 at `~/workspace/makefun/node22/v22.21.1/bin/node`,
headless Chrome at `/opt/meta-chromium/chrome`.

## 1. Logic tests — `node tests/logic.test.mjs`

Drives the pure rules (`world.js` + `story.js` + `config.js`), no browser.

- Result: **34 passed, 0 failed**
- Win path: fox → oil → oil clock → key → wind = won in exactly 5 steps,
  inventory `oil,key`, time still left (> 60 s).
- Wrong order: key before oil refused ("oil first"), key stays held, game
  still winnable afterwards.
- Selection: toggles on/off, survives a refusal.
- Cat: first pet purrs, second pet is a different line ("Momo remembers
  you"), petted counted.
- Oil on the cat refused ("Not the cat, Mira. The clock.").
- Window / music box / lantern each answer with their own line.
- Timer: 121 s of ticks → late, hotspots stop working.
- Floor click walks and drops the pending job; determinism: identical
  snapshots for identical inputs; Pip's lines follow progress (4 stages).
- Bug found and fixed by this test: the 120 s timer never fired — fixed
  steps of 1/60 s never sum to exactly 120 in binary floats. Fix: treat
  the last microsecond as midnight (`timeLeft <= 0.000001`).

## 2. Browser playtest — `node tests/cdp.mjs`

Headless Chrome via CDP (Node 22 built-in WebSocket), real mouse clicks
and real keys. The game is loaded from `file://` with
`--allow-file-access-from-files` — Chrome on this VM blocks
`http://localhost` navigation from CDP
(`ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS`); the entry itself is still
served over HTTP by `serve.ts` for real players. Chrome needs the Hatch
WebGL policy flags (`--hatch-webgl-allowed-domains-file` +
`--hatch-webgl-allowed-domains-sha256`, file `/tmp/webgl-policy.txt`).

- Result: **23 passed, 0 failed**
- Screenshots: 4 taken (`?shot=cover|start|wind|end&seed=1`, JPEG q82,
  `window.__shotReady` awaited), all 1280x720, all ≤ 256 KiB, all four
  sha256 hashes differ. Each viewed as an image (see §4).
- Playthrough with the mouse: title click starts; fox explains the order;
  oil taken; clock oiled; key taken; winding wins in 5 steps; end
  announced ("Midnight…").
- Keyboard: R restarts a fresh game; Tab + Enter uses the window
  ("Moonlight…"); R again resets the timer.
- Hover: cursor turns to `pointer` over a hotspot.
- Page exceptions: **0**.
- Bugs found and fixed by this test:
  1. `requestAnimationFrame` does not tick on its own in headless Chrome —
     the harness now pumps frames with tiny `Page.captureScreenshot` calls
     while waiting (test-only fix; the game is unchanged).
  2. Harness race: `waitSettled` read the snapshot before the click was
     consumed — fixed by pumping 250 ms after each click first.
  3. Real game bug: the midnight announcement was overwritten by the wind
     dialogue line — `playEvents` now lets the win/late announcement stand.

## 3. Serve + hand-in — `node serve.ts` / `node main.ts`

- `curl` on `serve.ts` (port 8095): `index.html` 200 (891 B),
  `src/main.js` 200 (7.951 B), path traversal `../main.ts` 404.
- `main.ts` run twice (`MAKEFUN_OUTPUT_DIR=/tmp/out1` and `/tmp/out2`):
  both wrote `dossier.json`, **byte-identical**:
  `sha256 326b2c071ab2cb23163a01d91da1dd9e0dc08121afdda2aa62e81a5944331261`,
  and `diff -r` of the two outputs is empty.
- `dossier.json`: 355.325 bytes (cap 1,5 MiB), keys `cover, images,
  schema, text`; lists all 10 game files and all 4 screenshots.
- `game/`: 10 files, 59.743 bytes (caps: 993 files, 48 MiB);
  `game/index.html` 891 bytes (cap 1 MiB).
- `screenshots/` total 219.363 bytes.

## 4. Screenshots viewed (as images, not text)

- `1-cover.jpg` (63.693 B, sha256 `fa7638fe…`): play at its richest —
  workshop, clock at 11:58, Mira, Pip, Momo, 8 glints, Pip's line about
  the key, HUD "1:14 to midnight" + objective, pockets with oil can +
  brass key. Readable at a glance.
- `2-start.jpg` (50.535 B, `45da6826…`): title panel over the dimmed
  workshop, oil can + key on the bench, fox and cat visible.
- `3-wind.jpg` (63.055 B, `4c69699d…`): hands near twelve, wind line,
  pockets fixed (icon no longer overlaps the labels).
- `4-end.jpg` (42.947 B, `079c046b…`): MIDNIGHT panel, "38s to spare",
  "Solved in 5 steps", clock at 12:00 behind.
- Fix from viewing: inventory slot text overlapped the item icons and
  the blurbs overflowed the slots — icons shrunk to 0.65, blurbs
  shortened ("clock oil", "warm brass"), screenshots re-taken and
  re-viewed. HUD corner zoomed to confirm "Tab · Enter · R" is not
  clipped (it is whole).

## 5. Submit-readiness checklist

- [x] `main.ts` is this entry's own code (header + pre-flight guard +
      readability fix), not the starter pasted in.
- [x] README carries the 3 live make.fun badges (bounty, rank, reward)
      with owner `miswa-ungkala` + repo `point-click-game`, the bounty
      link and referral code `sg70sg70`.
- [x] LICENSE is MIT at the root.
- [x] 4 screenshots, all real renders of this game's own code, ≤ 256 KiB,
      1280x720, first by name is the cover.
- [x] `vendor/makefun-game.ts` is the kit's copy, unchanged
      (sha256 `dc671875…` on both sides).
- [x] `main.ts` runs twice byte-identical; dossier within caps.
- [x] No network in the game: every file it loads is under `game/`,
      sounds are WebAudio synth, art is drawn by code.
- [ ] **For Bos:** the 4 JPGs are binary — push text files via the GitHub
      connector/CLI, but upload the JPGs through the browser web UI only
      (API upload corrupts binaries). Then `.makefun/owner.json`, About
      (website + topics), bundle, check, submit.
- [ ] **For Bos:** bundle with `--muse-usage` for this session's agent_id
      plus the parent run's, `--session` the rebuild session file,
      `--provider meta --effort default --mcp none --redact "Miswa Ungkala"`.
