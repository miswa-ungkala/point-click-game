// The Clockmaker's Fox — the four screenshot scenes behind ?shot=cover|start|
// wind|end. Each one sets a real game state (the same flags the player earns by
// playing) and freezes the clock, so the frame is what a short game really looks
// like and the same seed always gives the same frame. The cover is the richest
// play moment: both pocket objects, the oiled clock, Pip's line about the key.

import { INTRO, LINES, foxLineFor } from './story.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function armWorkshop(workshop, setup) {
  workshop.reset();
  setup(workshop.state);
}

export function stageShot(name, workshop) {
  const state = workshop.state;
  if (name === 'cover') {
    armWorkshop(workshop, (s) => {
      s.flags.metFox = true;
      s.flags.oilTaken = true;
      s.flags.keyTaken = true;
      s.flags.oiled = true;
      s.inventory.push('oil', 'key');
      s.selected = 'key';
      s.mira.x = 640;
      s.mira.target = 640;
      s.timeLeft = 74;
      s.dialogue = foxLineFor(s.flags);
      s.steps = 4;
    });
    return { screen: SCREEN_PLAY, best: null };
  }
  if (name === 'wind') {
    armWorkshop(workshop, (s) => {
      s.flags.metFox = true;
      s.flags.oilTaken = true;
      s.flags.keyTaken = true;
      s.flags.oiled = true;
      s.inventory.push('oil', 'key');
      s.selected = 'key';
      s.mira.x = 640;
      s.mira.target = 640;
      s.clockPose = 'winding';
      s.timeLeft = 41;
      s.dialogue = LINES.windClock;
      s.steps = 5;
    });
    return { screen: SCREEN_PLAY, best: null };
  }
  if (name === 'end') {
    armWorkshop(workshop, (s) => {
      s.flags.metFox = true;
      s.flags.oilTaken = true;
      s.flags.keyTaken = true;
      s.flags.oiled = true;
      s.flags.wound = true;
      s.flags.petted = 1;
      s.inventory.push('oil', 'key');
      s.mira.x = 640;
      s.mira.target = 640;
      s.timeLeft = 38;
      s.won = true;
      s.steps = 5;
    });
    return { screen: SCREEN_END, best: 38 };
  }
  armWorkshop(workshop, (s) => {
    s.dialogue = INTRO;
  });
  return { screen: SCREEN_TITLE, best: null };
}
