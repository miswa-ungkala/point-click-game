// Input: mouse + keyboard. The cursor always says what will answer back:
// hover a hotspot and its label follows the mouse; click it and Mira walks
// there at once and uses it. Tab cycles hotspots, Enter uses the focused one,
// 1/2 pick an inventory item, Esc closes a dialogue or deselects.
import { FIELD, HOTSPOTS, INVENTORY } from './config.js';
import { ITEM_KEY, ITEM_OIL, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

export class Input {
  constructor(canvas, world, sound) {
    this.canvas = canvas;
    this.world = world;
    this.sound = sound;
    this.mouse = { x: FIELD.width / 2, y: FIELD.height / 2 };
    this.hover = null;
    this.focus = null; // keyboard-focused hotspot
    this.focusIndex = -1;
    this.t = 0;
    canvas.addEventListener('mousemove', (e) => this.onMove(e));
    canvas.addEventListener('click', (e) => this.onClick(e));
    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  /** Canvas pixels -> logical stage coordinates. */
  toStage(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  onMove(event) {
    const p = this.toStage(event);
    this.mouse = p;
    const s = this.world.state;
    if (s.screen !== SCREEN_PLAY || s.dialogue) {
      this.hover = null;
      this.canvas.style.cursor = 'default';
      return;
    }
    this.hover = this.world.hotspotAt(p.x, p.y);
    const inInventory = this.inventoryAt(p.x, p.y);
    this.canvas.style.cursor = this.hover || inInventory ? 'pointer' : 'default';
  }

  inventoryAt(x, y) {
    const strip = INVENTORY.strip;
    if (x < strip.x || x > strip.x + strip.w || y < strip.y || y > strip.y + strip.h) return null;
    const items = this.world.state.inventory;
    for (let i = 0; i < items.length; i += 1) {
      const sx = strip.x + 110 + i * (INVENTORY.slot + 8);
      if (x >= sx && x <= sx + INVENTORY.slot) return items[i];
    }
    return null;
  }

  onClick(event) {
    const s = this.world.state;
    const p = this.toStage(event);
    if (s.screen === SCREEN_TITLE) {
      this.sound.unlock();
      this.sound.blip();
      this.world.start();
      return;
    }
    if (s.screen === SCREEN_END) return;
    // A dialogue open: click finishes typing, or closes it.
    if (s.dialogue) {
      if (this.world.maybeFinish()) {
        this.sound.chime();
        return;
      }
      s.dialogue = null;
      return;
    }
    const item = this.inventoryAt(p.x, p.y);
    if (item) {
      this.sound.blip();
      this.world.clickInventory(item);
      return;
    }
    const hotspot = this.world.hotspotAt(p.x, p.y);
    if (!hotspot) return;
    // A pickup gets its own little two-note sound once Mira arrives.
    const had = this.world.state.inventory.length;
    this.world.clickHotspot(hotspot);
    const checkPickup = () => {
      if (this.world.state.inventory.length > had) this.sound.pickup();
      else this.sound.blip();
    };
    // The walk takes a moment; the sound follows the arrival, not the click.
    if (this.world.state.walkTarget) {
      const watch = setInterval(() => {
        if (!this.world.state.walkTarget) {
          clearInterval(watch);
          checkPickup();
        }
      }, 50);
    } else {
      checkPickup();
    }
  }

  onKey(event) {
    const s = this.world.state;
    if (event.key === 'Enter' || event.key === ' ') {
      if (s.screen === SCREEN_TITLE) {
        this.sound.unlock();
        this.world.start();
        event.preventDefault();
        return;
      }
      if (s.dialogue) {
        if (this.world.maybeFinish()) this.sound.chime();
        else s.dialogue = null;
        event.preventDefault();
        return;
      }
      if (s.screen === SCREEN_PLAY && this.focus) {
        this.world.clickHotspot(this.focus);
        event.preventDefault();
      }
      return;
    }
    if (s.screen !== SCREEN_PLAY) {
      if ((event.key === 'r' || event.key === 'R') && s.screen === SCREEN_END) {
        this.world.restart();
      }
      return;
    }
    if (event.key === 'Escape') {
      if (s.dialogue) s.dialogue = null;
      else if (s.selected) s.selected = null;
      return;
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      const dir = event.shiftKey ? -1 : 1;
      this.focusIndex = (this.focusIndex + dir + HOTSPOTS.length) % HOTSPOTS.length;
      this.focus = HOTSPOTS[this.focusIndex];
      return;
    }
    if (event.key === '1' && this.world.hasItem(ITEM_OIL)) this.world.clickInventory(ITEM_OIL);
    if (event.key === '2' && this.world.hasItem(ITEM_KEY)) this.world.clickInventory(ITEM_KEY);
    if (event.key === 'r' || event.key === 'R') this.world.restart();
  }
}
