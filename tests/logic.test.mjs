// The Clockmaker's Fox — logic tests, run with Node 22, no browser:
//   node tests/logic.test.mjs
// Drives the pure world (world.js + story.js + config.js) through the whole
// win path and the edge cases, and prints one PASS/FAIL line per check plus a
// summary. Exits 1 when anything fails.

import { createRandom } from '../game/src/random.js';
import { createWorkshop } from '../game/src/world.js';

const STEP = 1 / 60;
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

function fresh() {
  return createWorkshop(createRandom(1));
}

/** Click a hotspot, then run the fixed steps until Mira arrives and acts. */
function use(workshop, id) {
  workshop.clickHotspot(id);
  let guard = 0;
  while ((workshop.state.mira.walking || workshop.state.pending !== null) && guard < 1200) {
    workshop.tick(STEP, true);
    guard += 1;
  }
  return guard;
}

function winPath() {
  const workshop = fresh();
  use(workshop, 'fox');
  const foxLine = workshop.state.dialogue.text;
  use(workshop, 'oilcan');
  use(workshop, 'clock');
  use(workshop, 'key');
  use(workshop, 'clock');
  return { workshop, foxLine };
}

// --- 1. The five-step win path ---
{
  const { workshop, foxLine } = winPath();
  const snap = workshop.snapshot();
  check('win path: game is won', snap.won === true, JSON.stringify(snap));
  check('win path: exactly 5 hotspot uses', snap.steps === 5, `steps=${snap.steps}`);
  check('win path: inventory holds oil + key', snap.inventory.join(',') === 'oil,key', JSON.stringify(snap.inventory));
  check('win path: fox explains the order first', /Oil first/.test(foxLine), foxLine);
  check('win path: time still left', snap.timeLeft > 60, `timeLeft=${snap.timeLeft}`);
}

// --- 2. Wrong order: key before oil is refused, and the key stays held ---
{
  const workshop = fresh();
  use(workshop, 'key');
  use(workshop, 'clock');
  const snap = workshop.snapshot();
  check('wrong order: not won', snap.won === false);
  check('wrong order: clock not oiled', snap.flags.oiled === false);
  check('wrong order: refusal says oil first', /oil first/i.test(snap.dialogue ?? ''), snap.dialogue);
  check('wrong order: key still in inventory', snap.inventory.indexOf('key') !== -1);
  check('wrong order: key still selected-or-held after refusal', snap.inventory.indexOf('key') !== -1);
  // …and the same game can still be won afterwards: oil, then wind.
  use(workshop, 'oilcan');
  use(workshop, 'clock');
  use(workshop, 'clock');
  check('wrong order: recoverable, still wins', workshop.snapshot().won === true);
}

// --- 3. Selection does not stick ---
{
  const workshop = fresh();
  use(workshop, 'key');
  workshop.selectItem('key');
  check('selection: key selected', workshop.state.selected === 'key');
  use(workshop, 'clock');
  check('selection: still selected after the refusal', workshop.state.selected === 'key');
  workshop.selectItem('key');
  check('selection: tapping again puts it back', workshop.state.selected === null);
  workshop.selectItem('oil');
  check('selection: oil selects even when not held (harmless)', workshop.state.selected === 'oil');
  workshop.selectItem('oil');
  check('selection: toggles off again', workshop.state.selected === null);
}

// --- 4. Momo the cat remembers being petted ---
{
  const workshop = fresh();
  use(workshop, 'cat');
  const first = workshop.state.dialogue.text;
  use(workshop, 'cat');
  const second = workshop.state.dialogue.text;
  check('cat: first pet purrs', /purrs/.test(first), first);
  check('cat: second pet is a different line', /remembers/.test(second) && second !== first, second);
  check('cat: petted counted', workshop.state.flags.petted === 2);
}

// --- 5. Oil on the cat is refused, kindly ---
{
  const workshop = fresh();
  use(workshop, 'oilcan');
  workshop.selectItem('oil');
  use(workshop, 'cat');
  const snap = workshop.snapshot();
  check('oil on cat: refused, not won', snap.won === false && /Not the cat/.test(snap.dialogue ?? ''), snap.dialogue);
  check('oil on cat: oil still held', snap.inventory.indexOf('oil') !== -1);
}

// --- 6. The side moments answer ---
{
  const workshop = fresh();
  use(workshop, 'window');
  check('window: moonlight line', /Moonlight/.test(workshop.state.dialogue.text));
  use(workshop, 'musicbox');
  check('music box: lullaby line', /lullaby/.test(workshop.state.dialogue.text));
  use(workshop, 'lantern');
  check('lantern: honey line', /honey/.test(workshop.state.dialogue.text));
}

// --- 7. The two-minute clock can run out ---
{
  const workshop = fresh();
  workshop.clickHotspot('fox');
  let events = 0;
  for (let index = 0; index < Math.ceil(121 / STEP); index += 1) events |= workshop.tick(STEP, true);
  check('timer: midnight passes un-wound', workshop.state.late === true && events !== 0);
  check('timer: no hotspot works once late', workshop.clickHotspot('clock') === 0);
}

// --- 8. Clicking the floor walks and drops the pending job ---
{
  const workshop = fresh();
  workshop.clickHotspot('fox');
  workshop.clickFloor(200);
  check('floor: pending dropped', workshop.state.pending === null);
  let guard = 0;
  while (workshop.state.mira.walking && guard < 600) {
    workshop.tick(STEP, true);
    guard += 1;
  }
  check('floor: Mira walked to 200', Math.abs(workshop.state.mira.x - 200) < 1, `x=${workshop.state.mira.x}`);
  check('floor: fox never spoken to', workshop.state.flags.metFox === false);
}

// --- 9. Determinism: the same seed and the same clicks give the same game ---
{
  const a = winPath().workshop.snapshot();
  const b = winPath().workshop.snapshot();
  check('determinism: identical snapshots', JSON.stringify(a) === JSON.stringify(b));
}

// --- 10. Pip's lines follow the progress ---
{
  const workshop = fresh();
  use(workshop, 'fox');
  check('fox: first line is the order', /Oil first/.test(workshop.state.dialogue.text));
  use(workshop, 'fox');
  check('fox: second visit reminds', /twice now/.test(workshop.state.dialogue.text));
  use(workshop, 'oilcan');
  use(workshop, 'fox');
  check('fox: after oil, points at the clock', /Tip it into the clock/.test(workshop.state.dialogue.text));
  use(workshop, 'clock');
  use(workshop, 'fox');
  check('fox: after oiling, points at the key', /brass key/.test(workshop.state.dialogue.text));
}

console.log(`\nlogic: ${passed} passed, ${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
