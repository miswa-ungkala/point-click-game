// The Clockmaker's Fox — mouse and keyboard, in one place. A click walks Mira to
// the thing and uses it; Tab walks the focus from hotspot to hotspot, Enter uses
// the focused one, R restarts, M mutes. One-shot presses are queued as flags and
// taken once by the loop, so a press between two frames is never lost or doubled.

import { HOTSPOTS } from './config.js';
import { hotspotAt } from './world.js';

export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_MUTE = 4;
export const ACTION_TAB = 8;

const CONFIRM_KEYS = new Set(['Space', 'Enter']);
const RESTART_KEYS = new Set(['KeyR']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(canvas, toLogical) {
  let actions = 0;
  let mouse = { x: -1, y: -1 };
  let clicked = null;
  let focusIndex = -1;

  function logicalOf(event) {
    const rect = canvas.getBoundingClientRect();
    return toLogical(event.clientX - rect.left, event.clientY - rect.top);
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Tab') {
      if (!event.repeat) actions |= ACTION_TAB;
      event.preventDefault();
      return;
    }
    if (CONFIRM_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (RESTART_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
      event.preventDefault();
    } else if (MUTE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
      event.preventDefault();
    }
  });
  window.addEventListener('blur', () => {
    mouse = { x: -1, y: -1 };
  });
  canvas.addEventListener('pointermove', (event) => {
    mouse = logicalOf(event);
  });
  canvas.addEventListener('pointerleave', () => {
    mouse = { x: -1, y: -1 };
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = logicalOf(event);
    mouse = point;
    clicked = point;
  });

  return {
    /** The hotspot under the mouse right now, or null. */
    hover() {
      if (mouse.x < 0) return null;
      return hotspotAt(mouse.x, mouse.y);
    },
    /** The click since the last call, as {x, y} in playfield coordinates, or null. */
    takeClick() {
      const point = clicked;
      clicked = null;
      return point;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The hotspot Tab has focused, or null when Tab has not been pressed yet. */
    focus() {
      if (focusIndex < 0) return null;
      return HOTSPOTS[focusIndex];
    },
    focusIndex() {
      return focusIndex;
    },
    /** Move the Tab focus to the next hotspot, wrapping round. */
    cycleFocus() {
      focusIndex = (focusIndex + 1) % HOTSPOTS.length;
      return HOTSPOTS[focusIndex];
    },
    clearFocus() {
      focusIndex = -1;
    },
  };
}
