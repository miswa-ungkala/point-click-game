// The screenshot scenes behind ?shot=play|start|wind|ending. Each one sets
// the real world to a real state a player can reach — no fake pixels, no
// edited frames — then the renderer paints it once at a frozen scene time,
// so the same seed always gives the same frame.
import { LINES } from './story.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

// Fixed scene time for every shot: pendulum mid-swing, dust frozen, cat
// mid-breath. Deterministic pixels.
export const SHOT_TIME = 3.2;

/**
 * Set `world` to the named scene (play, start, wind or ending) and return
 * the screen to draw. Unknown names fall back to play.
 *
 * NOTE: reset() replaces the state object, so the state handle is taken
 * AFTER the single reset below — a handle taken before it would point at
 * a discarded state.
 */
export function stageShot(name, world) {
  world.reset(1);
  const s = world.state;
  if (name === 'start') {
    s.screen = SCREEN_TITLE;
    s.mira.x = 330;
    return { screen: SCREEN_TITLE };
  }
  if (name === 'wind') {
    // Mid-puzzle: oil done, key in hand, Mira at the clock about to wind it.
    world.start();
    s.inventory = ['oil', 'key'];
    s.selected = 'key';
    s.flags.talkedFox = 1;
    s.flags.clockOiled = true;
    s.mira.x = 890;
    s.dialogue = LINES.windClock;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'ending') {
    // Won: the bell has rung, the lantern is lit, the ending card is up.
    world.start();
    s.inventory = ['oil', 'key'];
    s.flags.talkedFox = 2;
    s.flags.clockOiled = true;
    s.flags.clockWound = true;
    s.flags.won = true;
    s.flags.catPetted = 1;
    s.winAtMs = 42000;
    s.timeMs = 42000;
    s.steps = 9;
    s.mira.x = 610;
    s.screen = SCREEN_END;
    s.dialogue = LINES.win;
    return { screen: SCREEN_END };
  }
  // play (the cover): Mira by the fox, dialogue open, inventory holding
  // both objects — scene, character, hotspots, dialogue, inventory in one frame.
  // Mira stands right of the dialogue box (x=700) so she stays visible
  // while talking to the fox — the box covers x 24–644.
  world.start();
  s.inventory = ['oil', 'key'];
  s.flags.talkedFox = 1;
  s.flags.clockOiled = true;
  s.mira.x = 700;
  s.dialogue = LINES.foxAfterOil;
  return { screen: SCREEN_PLAY };
}
