// Boot + game loop. One fixed-step simulation (60 updates a second, whatever
// the display's rate) and one paint per animation frame. The canvas is a
// fixed 1280x720 stage scaled to the window, so the game looks the same on
// every desktop. `?shot=<name>&seed=<n>` stages a screenshot scene instead
// of starting the title screen, and sets window.__shotReady when painted.
import { FIELD, STEP } from './config.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { SHOT_TIME, stageShot } from './shots.js';
import { Sound } from './sound.js';
import { World } from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);

const world = new World();
const sound = new Sound();
const renderer = new Renderer(canvas);
const input = new Input(canvas, world, sound);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}

window.addEventListener('resize', fitCanvas);
fitCanvas();

const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;
let shot = null;
if (shotName) {
  world.reset(seed);
  shot = stageShot(shotName, world);
  // Screenshots show the whole dialogue line at once, not mid-typewriter.
  renderer.lastDialogue = world.state.dialogue;
  renderer.typed = 100000;
  renderer.render(world.state, { hover: null, focus: null, mouse: input.mouse, t: SHOT_TIME }, SHOT_TIME);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  let sceneTime = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      world.step(STEP);
      sceneTime += STEP;
      acc -= STEP;
    }
    input.t = sceneTime;
    renderer.render(world.state, {
      hover: input.hover,
      focus: input.focus,
      mouse: input.mouse,
      t: sceneTime,
    }, sceneTime);
    // Announce the open dialogue to screen readers, once per line.
    const d = world.state.dialogue;
    if (d && status.textContent !== d.text) status.textContent = d.text;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// A small handle for the automated play tests (and nothing else): the live
// world, the shot stager and the scene time. Invisible to players.
window.__game = { world, input, renderer, stageShot, shot };
