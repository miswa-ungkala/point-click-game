// The Clockmaker's Fox — the rules and the state, with no drawing and no browser
// in it: Mira walking, the eight hotspots, the two-object inventory, the order
// puzzle (oil before key), the two-minute clock, and the lines Pip and Momo say.
// step() advances one fixed step and returns what happened as bit flags, so the
// caller can play sounds without the world knowing about screens or speakers.
// Nothing here allocates after createWorkshop returns.

import { FIELD, HOTSPOTS, MIDNIGHT_SECONDS, REACH, WALK_SPEED } from './config.js';
import { LINES, foxLineFor, objectiveFor } from './story.js';

export const EVENT_WALK = 1;
export const EVENT_SAY = 2;
export const EVENT_TAKE = 4;
export const EVENT_OIL = 8;
export const EVENT_WIND = 16;
export const EVENT_WIN = 32;
export const EVENT_LATE = 64;
export const EVENT_PET = 128;
export const EVENT_TUNE = 256;

/** How long a dialogue line stays up before it fades on its own. */
const LINE_SECONDS = 6;

export function hotspotAt(x, y) {
  for (let index = 0; index < HOTSPOTS.length; index += 1) {
    const spot = HOTSPOTS[index];
    if (x >= spot.rect.x && x <= spot.rect.x + spot.rect.w && y >= spot.rect.y && y <= spot.rect.y + spot.rect.h) return spot;
  }
  return null;
}

export function createWorkshop(random) {
  const dust = [];
  for (let index = 0; index < 26; index += 1) {
    dust.push({ x: random() * FIELD.width, y: random() * 420 + 40, r: 1 + random() * 2, drift: 4 + random() * 8 });
  }
  const mira = { x: FIELD.width / 2, target: FIELD.width / 2, walking: false, facing: -1, bob: 0 };
  const flags = {
    metFox: false,
    oilTaken: false,
    keyTaken: false,
    oiled: false,
    wound: false,
    petted: 0,
    windowSeen: false,
    musicHeard: false,
    lampSeen: false,
  };
  const state = {
    mira,
    flags,
    inventory: [],
    selected: null,
    dialogue: null,
    dialogueAge: 0,
    timeLeft: MIDNIGHT_SECONDS,
    won: false,
    late: false,
    steps: 0,
    elapsed: 0,
    dust,
    pending: null,
  };

  function reset() {
    mira.x = FIELD.width / 2;
    mira.target = mira.x;
    mira.walking = false;
    mira.facing = -1;
    mira.bob = 0;
    for (const key of Object.keys(flags)) flags[key] = key === 'petted' ? 0 : false;
    state.inventory.length = 0;
    state.selected = null;
    state.dialogue = null;
    state.dialogueAge = 0;
    state.timeLeft = MIDNIGHT_SECONDS;
    state.won = false;
    state.late = false;
    state.steps = 0;
    state.elapsed = 0;
    state.pending = null;
    state.clockPose = undefined;
  }

  function say(line) {
    state.dialogue = line;
    state.dialogueAge = 0;
    return EVENT_SAY;
  }

  function has(item) {
    return state.inventory.indexOf(item) !== -1;
  }

  function take(item) {
    if (!has(item)) state.inventory.push(item);
  }

  function walkTo(x) {
    mira.target = Math.max(24, Math.min(FIELD.width - 24, x));
    mira.walking = true;
    return EVENT_WALK;
  }

  /** The item the click should spend, if any: the selected one, else the obvious one for the clock. */
  function itemFor(spotId) {
    if (state.selected !== null) return state.selected;
    if (spotId === 'clock') {
      // Holding the key before the oil is the classic mistake: spend the key so
      // the clock answers with its refusal, and the key stays in her hand.
      if (!flags.oiled) return has('oil') ? 'oil' : has('key') ? 'key' : null;
      if (has('key')) return 'key';
    }
    return null;
  }

  function applyHotspot(spotId, item) {
    let events = 0;
    state.steps += 1;
    if (spotId === 'fox') {
      if (item === 'oil') events |= say(LINES.oilOnFox);
      else if (item === 'key') events |= say(LINES.keyOnFox);
      else {
        const line = foxLineFor(flags);
        flags.metFox = true;
        events |= say(line);
      }
      return events;
    }
    if (spotId === 'oilcan') {
      if (item !== null) {
        events |= say(LINES.wrongUse);
        return events;
      }
      if (flags.oilTaken) {
        events |= say(LINES.oilEmpty);
        return events;
      }
      flags.oilTaken = true;
      take('oil');
      events |= EVENT_TAKE | say(LINES.takeOil);
      return events;
    }
    if (spotId === 'key') {
      if (item !== null) {
        events |= say(LINES.wrongUse);
        return events;
      }
      if (flags.keyTaken) {
        events |= say(LINES.keyGone);
        return events;
      }
      flags.keyTaken = true;
      take('key');
      events |= EVENT_TAKE | say(LINES.takeKey);
      return events;
    }
    if (spotId === 'clock') {
      if (item === 'oil') {
        if (flags.oiled) events |= say(LINES.clockOiled);
        else {
          flags.oiled = true;
          events |= EVENT_OIL | say(LINES.oilClock);
        }
        return events;
      }
      if (item === 'key') {
        if (!flags.oiled) {
          events |= say(LINES.keyTooSoon);
          return events;
        }
        if (flags.wound) {
          events |= say(LINES.clockWound);
          return events;
        }
        flags.wound = true;
        state.won = true;
        events |= EVENT_WIND | EVENT_WIN | say(LINES.windClock);
        return events;
      }
      if (flags.wound) events |= say(LINES.clockWound);
      else if (flags.oiled) events |= say(LINES.clockOiled);
      else events |= say(LINES.clockIdle);
      return events;
    }
    if (spotId === 'cat') {
      if (item === 'oil') {
        events |= say(LINES.oilOnCat);
        return events;
      }
      if (item === 'key') {
        events |= say(LINES.keyOnCat);
        return events;
      }
      flags.petted += 1;
      events |= EVENT_PET | say(flags.petted === 1 ? LINES.petCatFirst : LINES.petCatAgain);
      return events;
    }
    if (spotId === 'window') {
      flags.windowSeen = true;
      events |= say(item === null ? LINES.window : LINES.wrongUse);
      return events;
    }
    if (spotId === 'musicbox') {
      flags.musicHeard = true;
      events |= EVENT_TUNE | say(item === null ? LINES.musicbox : LINES.wrongUse);
      return events;
    }
    if (spotId === 'lantern') {
      flags.lampSeen = true;
      events |= say(item === null ? LINES.lantern : LINES.wrongUse);
      return events;
    }
    return events;
  }

  /**
   * Click a hotspot: Mira walks to it first, then uses it on arrival — walking
   * and using answer at once. Clicking it again while she walks re-aims her.
   */
  function clickHotspot(spotId) {
    if (state.won || state.late) return 0;
    const spot = HOTSPOTS.find((entry) => entry.id === spotId);
    if (spot === undefined) return 0;
    const item = itemFor(spotId);
    if (Math.abs(mira.x - spot.stand) <= REACH && !mira.walking) return applyHotspot(spotId, item);
    state.pending = { id: spotId, item };
    return walkTo(spot.stand);
  }

  /** Click the floor: walk there, and drop whatever she was about to do. */
  function clickFloor(x) {
    if (state.won || state.late) return 0;
    state.pending = null;
    return walkTo(x);
  }

  /** Tap an inventory slot: pick the object up, or put it back down. */
  function selectItem(item) {
    if (state.won || state.late) return 0;
    state.selected = state.selected === item ? null : item;
    return EVENT_SAY;
  }

  /**
   * One fixed step. The timer only runs while the caller says the game is in
   * play; walking always runs, so a staged screenshot never moves Mira.
   */
  function tick(dt, playing) {
    let events = 0;
    state.elapsed += dt;
    if (state.dialogue !== null) {
      state.dialogueAge += dt;
      if (state.dialogueAge >= LINE_SECONDS) {
        state.dialogue = null;
        state.dialogueAge = 0;
      }
    }
    if (playing && !state.won && !state.late) {
      // A fixed step is 1/60 s, which no binary float holds exactly: treat the
      // last microsecond as midnight, or the clock would never strike.
      state.timeLeft -= dt;
      if (state.timeLeft <= 0.000001) {
        state.timeLeft = 0;
        state.late = true;
        events |= EVENT_LATE;
      }
    }
    if (mira.walking) {
      const distance = mira.target - mira.x;
      const stride = WALK_SPEED * dt;
      mira.facing = distance < 0 ? -1 : 1;
      if (Math.abs(distance) <= stride) {
        mira.x = mira.target;
        mira.walking = false;
        mira.bob = 0;
        if (state.pending !== null) {
          const job = state.pending;
          state.pending = null;
          events |= applyHotspot(job.id, job.item);
        }
      } else {
        mira.x += Math.sign(distance) * stride;
        mira.bob += dt * 10;
      }
    }
    return events;
  }

  /** A plain-object view of the state, for the playtest harness and the debugger. */
  function snapshot() {
    return {
      x: Math.round(mira.x),
      walking: mira.walking,
      inventory: [...state.inventory],
      selected: state.selected,
      flags: { ...flags },
      timeLeft: Math.round(state.timeLeft),
      won: state.won,
      late: state.late,
      steps: state.steps,
      dialogue: state.dialogue === null ? null : `${state.dialogue.speaker}: ${state.dialogue.text}`,
      objective: objectiveFor(flags),
      pending: state.pending === null ? null : state.pending.id,
    };
  }

  reset();
  return { state, reset, hotspotAt, clickHotspot, clickFloor, selectItem, tick, snapshot };
}
