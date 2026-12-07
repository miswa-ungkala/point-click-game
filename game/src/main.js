// The Clockmaker's Fox — boot and the one loop: input is read every frame, the
// world advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the renderer paints what is there. The game moves between four
// screens: title, play, midnight and too-late.
//
// ?seed=N fixes the dust and the pendulum. ?shot=cover|start|wind|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { BEST_KEY, FIELD, HOTSPOTS, STEP } from './config.js';
import { INTRO, objectiveFor } from './story.js';
import { createRandom } from './random.js';
import { createWorkshop, EVENT_LATE, EVENT_OIL, EVENT_PET, EVENT_TAKE, EVENT_TUNE, EVENT_WIN, EVENT_WIND, hotspotAt } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_RESTART, ACTION_TAB, createInput } from './input.js';
import { createRenderer, SCREEN_END, SCREEN_LATE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** The inventory strip's two slots, in playfield coordinates, for click-to-select. */
const POCKET_SLOTS = [
  { item: 'oil', x: 996, y: 642, w: 104, h: 52 },
  { item: 'key', x: 1112, y: 642, w: 104, h: 52 },
];

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const workshop = createWorkshop(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

/** The playfield point under a CSS pixel on the canvas, for clicks and hover. */
function toLogical(cssX, cssY) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
  const offsetX = (rect.width - FIELD.width * scale) / 2;
  const offsetY = (rect.height - FIELD.height * scale) / 2;
  return { x: (cssX - offsetX) / scale, y: (cssY - offsetY) / scale };
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '', 10) || null;
  } catch {
    return null;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best finish then lasts this visit only.
  }
}

function pocketAt(point) {
  for (const slot of POCKET_SLOTS) {
    if (point.x >= slot.x && point.x <= slot.x + slot.w && point.y >= slot.y && point.y <= slot.y + slot.h) return slot.item;
  }
  return null;
}

function runShot(name) {
  const scene = stageShot(name, workshop);
  let painted = 0;
  function paint() {
    renderer.draw(workshop.state, scene.screen, scene.best, null, -1, objectiveFor(workshop.state.flags));
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, toLogical);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let hoverId = null;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each line.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    workshop.reset();
    workshop.state.dialogue = INTRO;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Two minutes to midnight.');
  }

  function endGame(won) {
    if (won) {
      screen = SCREEN_END;
      const left = Math.round(workshop.state.timeLeft);
      if (best === null || left > best) {
        best = left;
        saveBest(best);
      }
      announce(`Midnight. The clock strikes twelve, right on time. ${left} seconds to spare.`);
    } else {
      screen = SCREEN_LATE;
      announce('Too late. Midnight passed in silence.');
    }
  }

  function playEvents(events) {
    if (events & EVENT_WIN) {
      sound.bells();
      endGame(true);
    } else if (events & EVENT_LATE) {
      sound.refuse();
      endGame(false);
    } else if (events & EVENT_WIND) sound.wind();
    else if (events & EVENT_OIL) sound.oil();
    else if (events & EVENT_TAKE) sound.take();
    else if (events & EVENT_PET) sound.pet();
    else if (events & EVENT_TUNE) sound.tune();
    // The midnight (or too-late) announcement stands on its own: the wind
    // line must not talk over it.
    if (!(events & (EVENT_WIN | EVENT_LATE)) && workshop.state.dialogue !== null) {
      announce(`${workshop.state.dialogue.speaker}: ${workshop.state.dialogue.text}`);
    }
  }

  function handleClick(point) {
    sound.unlock();
    sound.click();
    if (screen !== SCREEN_PLAY) {
      if (screen === SCREEN_TITLE) startGame();
      return;
    }
    const pocket = pocketAt(point);
    if (pocket !== null && workshop.state.inventory.indexOf(pocket) !== -1) {
      workshop.selectItem(pocket);
      return;
    }
    const spot = hotspotAt(point.x, point.y);
    if (spot !== null) {
      playEvents(workshop.clickHotspot(spot.id));
      return;
    }
    workshop.clickFloor(point.x);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) {
      startGame();
      return;
    }
    if (actions & ACTION_TAB && screen === SCREEN_PLAY) {
      const spot = input.cycleFocus();
      announce(`${spot.label}. Press Enter to use it.`);
      return;
    }
    if (actions & ACTION_CONFIRM) {
      sound.unlock();
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_END || screen === SCREEN_LATE) startGame();
      else if (screen === SCREEN_PLAY && input.focus() !== null) {
        playEvents(workshop.clickHotspot(input.focus().id));
      }
    }
  }

  function step() {
    const events = workshop.tick(STEP, screen === SCREEN_PLAY);
    if (events !== 0) playEvents(events);
    sound.secondTick(performance.now());
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const clicked = input.takeClick();
    if (clicked !== null) handleClick(clicked);
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const hover = screen === SCREEN_PLAY ? input.hover() : null;
    hoverId = hover === null ? null : hover.id;
    canvas.style.cursor = hover === null ? 'default' : 'pointer';
    renderer.draw(workshop.state, screen, best, hoverId, input.focusIndex(), objectiveFor(workshop.state.flags));
  }

  // Leaving the tab stops the clock rather than letting midnight pass unseen:
  // the loop itself stalls while hidden, so the timer stalls with it.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) announce('Paused — the clock waits for you.');
  });

  announce("The Clockmaker's Fox. Click or press Enter to begin.");
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// A plain-object view for the playtest harness: no functions, nothing to run.
window.__clockfox = {
  snapshot() {
    return workshop.snapshot();
  },
  hotspots() {
    return HOTSPOTS.map((spot) => ({ id: spot.id, rect: spot.rect, stand: spot.stand }));
  },
};
