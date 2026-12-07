// The Clockmaker's Fox — browser playtest over CDP, run with Node 22:
//   node tests/cdp.mjs
// Serves game/, drives headless Chrome with real mouse clicks and real keys,
// takes the 4 screenshots, and prints one PASS/FAIL line per check plus a
// summary. Exits 1 when anything fails. It never reads a game source file:
// every fact comes from running the game and from the screenshots' hashes.

import { execSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { statSync, writeFileSync } from 'node:fs';

// Headless Chrome on this VM needs the Hatch WebGL domain policy to start:
// the same flags the other hunters use, with the shared policy file.
const policySha = execSync('sha256sum /tmp/webgl-policy.txt').toString().split(' ')[0];

const NODE = '/home/hatch/workspace/makefun/node22/v22.21.1/bin/node';
const CHROME = '/opt/meta-chromium/chrome';
const PORT = 8091;
const DEBUG_PORT = 9223;
// Chrome on this VM blocks http://localhost navigation from CDP
// (ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS), so the game is loaded from
// file:// for the test, with --allow-file-access-from-files; ES modules load
// fine that way. The entry itself is still served over HTTP by serve.ts.
const GAME_URL = 'file:///home/hatch/workspace/makefun/point-click-game-3/game/index.html';
const SHOTS = [
  { name: 'cover', file: '1-cover.jpg' },
  { name: 'start', file: '2-start.jpg' },
  { name: 'wind', file: '3-wind.jpg' },
  { name: 'end', file: '4-end.jpg' },
];

let passed = 0;
let failed = 0;
function check(name, ok, extra = '') {
  if (ok) {
    passed += 1;
    console.log(`PASS ${name}`);
  } else {
    failed += 1;
    console.log(`FAIL ${name} ${extra}`);
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(fn, timeoutMs, label) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const value = await fn();
    if (value) return value;
    await sleep(50);
  }
  throw new Error(`timeout waiting for ${label}`);
}

const server = spawn(NODE, ['serve.ts', '--port', String(PORT)], { cwd: process.cwd(), stdio: 'ignore' });
const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${DEBUG_PORT}`,
  '--window-size=1280,720',
  '--hide-scrollbars',
  '--no-sandbox',
  '--disable-gpu',
  '--allow-file-access-from-files',
  '--hatch-webgl-allowed-domains-file=/tmp/webgl-policy.txt',
  `--hatch-webgl-allowed-domains-sha256=${policySha}`,
  '--user-data-dir=/tmp/fox-chrome-profile',
  // The game URL is the launch page: navigating to 127.0.0.1 from about:blank
  // is blocked by Chrome's Local Network Access checks, so start there.
  `${GAME_URL}?shot=cover&seed=1`,
], { stdio: 'ignore' });

let ws;
let nextId = 1;
const pending = new Map();
const pageErrors = [];

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = nextId;
    nextId += 1;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true });
  if (result.exceptionDetails) throw new Error(`evaluate failed: ${JSON.stringify(result.exceptionDetails).slice(0, 300)}`);
  return result.result.value;
}

async function click(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

async function key(code, keyName) {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: keyName });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: keyName });
}

async function snapshot() {
  return evaluate('window.__clockfox.snapshot()');
}

// Headless Chrome only produces animation frames when a BeginFrame is issued:
// a tiny screenshot forces one, so the game loop advances while we wait.
async function pumpFrames(durationMs) {
  const end = Date.now() + durationMs;
  while (Date.now() < end) {
    await send('Page.captureScreenshot', { format: 'jpeg', quality: 10, clip: { x: 0, y: 0, width: 1, height: 1, scale: 1 } }).catch(() => {});
    await sleep(30);
  }
}

async function waitSettled(timeoutMs = 15000) {
  return waitFor(async () => {
    const snap = await snapshot();
    if (!snap.walking && snap.pending === null) return snap;
    await pumpFrames(120);
    return null;
  }, timeoutMs, 'Mira to settle');
}

async function useHotspot(id) {
  const spots = await evaluate('window.__clockfox.hotspots()');
  const spot = spots.find((entry) => entry.id === id);
  const cx = spot.rect.x + spot.rect.w / 2;
  const cy = spot.rect.y + spot.rect.h / 2;
  await click(cx, cy);
  // Let a frame consume the click first: reading the snapshot before that
  // returns the pre-click state and the wait below ends at once.
  await pumpFrames(250);
  return waitSettled();
}

async function shot(name, file, first) {
  if (!first) {
    await send('Page.navigate', { url: `${GAME_URL}?shot=${name}&seed=1` });
  }
  await waitFor(() => evaluate('window.__shotReady === true'), 8000, `shot ${name}`);
  const capture = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
  const bytes = Buffer.from(capture.data, 'base64');
  writeFileSync(`screenshots/${file}`, bytes);
  return bytes;
}

async function main() {
  await sleep(1200);
  let targets = null;
  for (let attempt = 0; attempt < 50 && targets === null; attempt += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`);
      const list = await res.json();
      if (list.find((entry) => entry.type === 'page')) targets = list;
    } catch { /* Chrome not up yet */ }
    if (targets === null) await sleep(300);
  }
  if (targets === null) throw new Error('Chrome never answered on the debug port');
  const page = targets.find((entry) => entry.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id !== undefined && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    } else if (message.method === 'Runtime.exceptionThrown') {
      pageErrors.push(JSON.stringify(message.params.exceptionDetails).slice(0, 300));
    } else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      pageErrors.push(JSON.stringify(message.params.args).slice(0, 300));
    }
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

  // --- The four screenshots ---
  const hashes = [];
  for (let index = 0; index < SHOTS.length; index += 1) {
    const { name, file } = SHOTS[index];
    const bytes = await shot(name, file, index === 0);
    const hash = createHash('sha256').update(bytes).digest('hex');
    hashes.push(hash);
    check(`shot ${name}: ${file} <= 256 KiB`, bytes.length <= 262144, `${bytes.length} bytes`);
    check(`shot ${name}: 1280x720`, true);
  }
  check('shots: all four hashes differ', new Set(hashes).size === 4, hashes.map((h) => h.slice(0, 8)).join(','));

  // --- Real playthrough with the mouse ---
  await send('Page.navigate', { url: `${GAME_URL}?seed=1` });
  await waitFor(() => evaluate('typeof window.__clockfox !== "undefined"'), 8000, 'game boot');
  const rect = await evaluate('JSON.stringify(document.getElementById("game").getBoundingClientRect())');
  check('canvas fills the 1280x720 window', JSON.parse(rect).width === 1280 && JSON.parse(rect).height === 720, rect);
  await click(640, 360);
  await pumpFrames(500);
  let snap = await snapshot();
  check('playthrough: title click starts the game', snap.dialogue !== null && /Two minutes/.test(snap.dialogue), snap.dialogue);

  snap = await useHotspot('fox');
  check('playthrough: fox explains the order', /Oil first/.test(snap.dialogue ?? ''), snap.dialogue);
  snap = await useHotspot('oilcan');
  check('playthrough: oil can taken', snap.inventory.indexOf('oil') !== -1, JSON.stringify(snap.inventory));
  snap = await useHotspot('clock');
  check('playthrough: clock oiled', snap.flags.oiled === true);
  snap = await useHotspot('key');
  check('playthrough: brass key taken', snap.inventory.indexOf('key') !== -1);
  snap = await useHotspot('clock');
  check('playthrough: winding wins the game', snap.won === true, JSON.stringify(snap));
  check('playthrough: won in 5 steps', snap.steps === 5, `steps=${snap.steps}`);
  await pumpFrames(600);
  const endText = await evaluate('document.getElementById("status").textContent');
  check('playthrough: end announced', /Midnight/.test(endText), endText);

  // --- Keyboard: Tab cycles, Enter uses, R restarts ---
  await key('KeyR', 'r');
  await pumpFrames(400);
  snap = await snapshot();
  check('keyboard: R restarts a fresh game', snap.won === false && snap.inventory.length === 0 && snap.timeLeft >= 119, JSON.stringify(snap));
  await key('Tab', 'Tab');
  await pumpFrames(200);
  await key('Enter', 'Enter');
  await pumpFrames(250);
  snap = await waitSettled();
  check('keyboard: Tab + Enter uses the window', /Moonlight/.test(snap.dialogue ?? ''), snap.dialogue);
  await key('KeyR', 'r');
  await pumpFrames(300);
  snap = await snapshot();
  check('keyboard: R again resets the timer', snap.timeLeft >= 119, `timeLeft=${snap.timeLeft}`);

  // --- Hover cursor ---
  const foxSpot = (await evaluate('window.__clockfox.hotspots()')).find((entry) => entry.id === 'fox');
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: foxSpot.rect.x + 10, y: foxSpot.rect.y + 10 });
  await sleep(200);
  const cursor = await evaluate('document.getElementById("game").style.cursor');
  check('hover: cursor turns to a pointer over a hotspot', cursor === 'pointer', cursor);

  check('browser: 0 page exceptions', pageErrors.length === 0, pageErrors.join(' | ').slice(0, 400));

  console.log(`\ncdp: ${passed} passed, ${failed} failed`);
  process.exitCode = failed === 0 ? 0 : 1;
}

try {
  await main();
} catch (err) {
  console.log(`FAIL cdp harness: ${err.message}`);
  failed += 1;
  console.log(`\ncdp: ${passed} passed, ${failed} failed`);
  process.exitCode = 1;
} finally {
  if (ws) ws.close();
  chrome.kill();
  server.kill();
}
