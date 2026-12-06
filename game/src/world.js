// The world: everything that can change in the attic, and what happens when
// Mira walks to a hotspot and uses it. No DOM here — Node can import this
// file and play a whole game through it, which is how the tests drive it.
import { FIELD, HOTSPOTS, MIRA_START, WALK_SPEED } from './config.js';
import { LINES } from './story.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

export const ITEM_OIL = 'oil';
export const ITEM_KEY = 'key';

export const ITEM_LABELS = {
  [ITEM_OIL]: 'Oil can',
  [ITEM_KEY]: 'Brass key',
};

export function freshState() {
  return {
    screen: SCREEN_TITLE,
    seed: 1,
    mira: { x: MIRA_START.x, y: MIRA_START.y, facing: 1, walking: false, bob: 0 },
    // Where Mira is walking to, and what she will do when she arrives.
    walkTarget: null, // { x, then: { kind, hotspot } }
    inventory: [], // item ids, in pickup order
    selected: null, // selected inventory item id, or null
    flags: {
      talkedFox: 0,
      catPetted: 0,
      musicPlayed: false,
      clockOiled: false,
      clockWound: false,
      won: false,
    },
    dialogue: null, // { speaker, text } shown in the dialogue box
    steps: 0, // hotspot uses, for the ending panel
    timeMs: 0, // play time, from the fixed-step clock only
    winAtMs: null,
  };
}

export class World {
  constructor() {
    this.state = freshState();
  }

  reset(seed = 1) {
    this.state = freshState();
    this.state.seed = seed;
  }

  start() {
    this.state.screen = SCREEN_PLAY;
    this.state.dialogue = LINES.intro;
  }

  /** The hotspot whose zone holds (x, y), or null. Later zones win overlaps. */
  hotspotAt(x, y) {
    for (let i = HOTSPOTS.length - 1; i >= 0; i -= 1) {
      const h = HOTSPOTS[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  hotspotById(id) {
    return HOTSPOTS.find((h) => h.id === id) ?? null;
  }

  hasItem(item) {
    return this.state.inventory.includes(item);
  }

  /** Queue a walk to a hotspot; `then` runs on arrival. Cancels any walk. */
  walkTo(hotspot, then) {
    this.state.walkTarget = { x: hotspot.walkX, then };
    this.state.mira.walking = true;
  }

  /** One fixed step of simulation (dt in seconds). */
  step(dt) {
    const s = this.state;
    if (s.screen !== SCREEN_PLAY) return;
    s.timeMs += dt * 1000;
    const target = s.walkTarget;
    if (!target) {
      s.mira.walking = false;
      return;
    }
    const dx = target.x - s.mira.x;
    const stepPx = WALK_SPEED * dt;
    if (Math.abs(dx) <= stepPx) {
      s.mira.x = target.x;
      s.mira.walking = false;
      s.walkTarget = null;
      if (target.then) this.act(target.then);
    } else {
      s.mira.x += Math.sign(dx) * stepPx;
      s.mira.facing = Math.sign(dx);
      s.mira.walking = true;
      s.mira.bob += dt * 14;
    }
  }

  /** Run one action now (the walk already finished). Returns the dialogue set. */
  act(action) {
    const s = this.state;
    s.steps += 1;
    const f = s.flags;
    switch (action.kind) {
      case 'talk-fox': {
        f.talkedFox += 1;
        if (f.won) s.dialogue = LINES.foxAfterKey;
        else if (f.clockOiled) s.dialogue = LINES.foxAfterOil;
        else if (f.talkedFox === 1) s.dialogue = LINES.foxFirst;
        else s.dialogue = LINES.foxRepeat;
        return s.dialogue;
      }
      case 'take-oil': {
        if (this.hasItem(ITEM_OIL)) s.dialogue = LINES.alreadyHaveOil;
        else {
          s.inventory.push(ITEM_OIL);
          s.dialogue = LINES.takeOil;
        }
        return s.dialogue;
      }
      case 'take-key': {
        if (this.hasItem(ITEM_KEY)) s.dialogue = LINES.alreadyHaveKey;
        else {
          s.inventory.push(ITEM_KEY);
          s.dialogue = LINES.takeKey;
        }
        return s.dialogue;
      }
      case 'use-clock': {
        // Whatever the outcome, the attempt spends the selected item's turn:
        // a refused use must not hijack the next click.
        const used = s.selected;
        s.selected = null;
        if (f.won) {
          s.dialogue = LINES.foxAfterKey;
        } else if (used === ITEM_OIL && !f.clockOiled) {
          f.clockOiled = true;
          s.dialogue = LINES.oilClock;
        } else if (used === ITEM_KEY && f.clockOiled && !f.clockWound) {
          f.clockWound = true;
          f.won = true;
          s.winAtMs = s.timeMs;
          s.dialogue = LINES.windClock;
        } else if (used === ITEM_KEY && !f.clockOiled) {
          s.dialogue = LINES.keyBeforeOil;
        } else if (used === ITEM_OIL && f.clockOiled) {
          s.dialogue = LINES.examineClockOiled;
        } else if (f.clockOiled) {
          s.dialogue = LINES.examineClockOiled;
        } else {
          s.dialogue = LINES.examineClockStopped;
        }
        return s.dialogue;
      }
      case 'pet-cat': {
        f.catPetted += 1;
        s.dialogue = f.catPetted === 1 ? LINES.catPet : LINES.catPetAgain;
        return s.dialogue;
      }
      case 'look-window': {
        s.dialogue = f.won ? LINES.windowAfterWin : LINES.windowLook;
        return s.dialogue;
      }
      case 'music-box': {
        f.musicPlayed = true;
        s.dialogue = f.won ? LINES.musicBoxAfterWin : LINES.musicBox;
        return s.dialogue;
      }
      case 'lantern': {
        s.dialogue = f.won ? LINES.lanternLit : LINES.lanternUnlit;
        return s.dialogue;
      }
      default:
        return s.dialogue;
    }
  }

  /** What a click on a hotspot means right now: walk there, then act. */
  clickHotspot(hotspot) {
    const s = this.state;
    if (s.screen !== SCREEN_PLAY) return null;
    // An item selected and aimed at the clock: use it there.
    if (hotspot.id === 'clock' && s.selected) {
      this.walkTo(hotspot, { kind: 'use-clock', hotspot });
      return 'use-clock';
    }
    // An item selected and aimed anywhere else: the wrong place, said kindly.
    if (s.selected) {
      s.dialogue = s.selected === ITEM_OIL ? LINES.useOilElsewhere : LINES.useKeyElsewhere;
      s.selected = null;
      return 'wrong-place';
    }
    const actionFor = {
      fox: 'talk-fox',
      oilcan: 'take-oil',
      key: 'take-key',
      clock: 'use-clock',
      cat: 'pet-cat',
      window: 'look-window',
      musicbox: 'music-box',
      lantern: 'lantern',
    };
    const kind = actionFor[hotspot.id];
    if (!kind) return null;
    // Already-taken items answer without the walk.
    if (kind === 'take-oil' && this.hasItem(ITEM_OIL)) return this.act({ kind });
    if (kind === 'take-key' && this.hasItem(ITEM_KEY)) return this.act({ kind });
    this.walkTo(hotspot, { kind, hotspot });
    return kind;
  }

  /** Click an inventory slot: select it, or deselect if it was selected. */
  clickInventory(item) {
    const s = this.state;
    if (!this.hasItem(item)) return null;
    s.selected = s.selected === item ? null : item;
    return s.selected;
  }

  /** Advance past the win dialogue into the ending screen. */
  maybeFinish() {
    const s = this.state;
    if (s.flags.won && s.screen === SCREEN_PLAY) {
      s.screen = SCREEN_END;
      s.dialogue = LINES.win;
      return true;
    }
    return false;
  }

  restart() {
    const seed = this.state.seed;
    this.reset(seed);
    this.start();
  }
}
