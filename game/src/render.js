// Everything the eye sees: the painted attic, the characters, the hotspots,
// the dialogue box and the inventory strip. All vector drawing on one canvas
// — no image files, no network — so the scene is the code's own art.
import { FIELD, FONT, HOTSPOTS, INVENTORY, PALETTE, UI_FONT } from './config.js';
import { seededValues } from './random.js';
import { ENDING, SPEAKERS, TITLE } from './story.js';
import { ITEM_LABELS, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

export { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE };

const STARS = seededValues(7, 24);
const DUST = seededValues(21, 30);
const BOARD_GRAIN = seededValues(33, 40);

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Wrap text to lines that fit maxWidth. */
function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line !== '') lines.push(line);
  return lines;
}

/** Clock hands for 11:58, or 12:00 once the clock is wound. */
function clockHands(wound) {
  if (wound) return { hour: 0, minute: 0 };
  const minute = (58 / 60) * Math.PI * 2 - Math.PI / 2;
  const hour = ((11 + 58 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  return { hour, minute };
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.typed = 0; // letters of the dialogue shown so far (typewriter)
    this.lastDialogue = null;
  }

  /** Paint one frame. `t` is seconds of scene time (frozen for screenshots). */
  render(state, ui, t) {
    const { ctx } = this;
    ctx.save();
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    this.paintRoom(state, t);
    this.paintWindow(state, t);
    this.paintClock(state, t);
    this.paintShelf(state);
    this.paintBench(state);
    this.paintRugAndCat(state, t);
    this.paintFox(state, t);
    this.paintMira(state, t);
    this.paintHotspotGlow(state, ui);
    if (state.screen === SCREEN_PLAY) {
      this.paintInventory(state, ui);
      this.paintDialogue(state, ui);
      this.paintHoverLabel(state, ui);
    }
    if (state.screen === SCREEN_TITLE) this.paintTitle(state);
    if (state.screen === SCREEN_END) this.paintEnding(state);
    ctx.restore();
  }

  // ---- the room ----------------------------------------------------------

  paintRoom(state, t) {
    const { ctx } = this;
    const lit = state.flags.won;
    const wall = ctx.createLinearGradient(0, 0, 0, FIELD.floorY);
    wall.addColorStop(0, lit ? '#4a3626' : PALETTE.wall);
    wall.addColorStop(1, lit ? '#3a2a1c' : PALETTE.wallDark);
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, FIELD.width, FIELD.floorY);
    // Wooden beams.
    ctx.fillStyle = PALETTE.beam;
    ctx.fillRect(0, 0, FIELD.width, 26);
    ctx.fillRect(0, 330, FIELD.width, 14);
    ctx.fillRect(310, 0, 18, FIELD.floorY);
    ctx.fillRect(760, 0, 18, FIELD.floorY);
    // Floor boards.
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, FIELD.floorY, FIELD.width, FIELD.height - FIELD.floorY);
    ctx.strokeStyle = PALETTE.floorLine;
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const y = FIELD.floorY + 16 + i * 15;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD.width, y);
      ctx.stroke();
    }
    for (let i = 0; i < BOARD_GRAIN.length; i += 1) {
      const x = BOARD_GRAIN[i] * FIELD.width;
      const y = FIELD.floorY + 8 + (i % 7) * 16;
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 40 + BOARD_GRAIN[(i + 5) % BOARD_GRAIN.length] * 60, y);
      ctx.stroke();
    }
    // Dust motes drifting in the lamplight (seeded, frozen by t in shots).
    ctx.fillStyle = 'rgba(255, 220, 150, 0.35)';
    for (let i = 0; i < DUST.length; i += 2) {
      const x = DUST[i] * FIELD.width;
      const y = 60 + DUST[i + 1] * 480 + Math.sin(t * 0.4 + i) * 6;
      ctx.fillRect(x, y, 2, 2);
    }
    // Warm lamp glow, stronger once the lanterns light.
    const glow = ctx.createRadialGradient(605, 130, 10, 605, 130, lit ? 560 : 320);
    glow.addColorStop(0, lit ? 'rgba(255, 205, 110, 0.34)' : 'rgba(255, 190, 90, 0.16)');
    glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  paintWindow(state, t) {
    const { ctx } = this;
    const x = 88;
    const y = 92;
    const w = 196;
    const h = 210;
    ctx.fillStyle = '#241a12';
    ctx.fillRect(x - 8, y - 8, w + 16, h + 16);
    const sky = ctx.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, '#16223e');
    sky.addColorStop(1, state.flags.won ? '#3a2a55' : '#1c2a4a');
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, h);
    // Stars.
    ctx.fillStyle = '#e8ecff';
    for (let i = 0; i < STARS.length; i += 2) {
      ctx.fillRect(x + 8 + STARS[i] * (w - 16), y + 8 + STARS[i + 1] * (h - 90), 2, 2);
    }
    // Moon.
    ctx.fillStyle = PALETTE.moon;
    ellipse(ctx, x + w - 52, y + 46, 26, 26);
    ctx.fillStyle = '#d9c9a3';
    ellipse(ctx, x + w - 60, y + 40, 5, 5);
    ellipse(ctx, x + w - 44, y + 56, 4, 4);
    // Rooftops below.
    ctx.fillStyle = '#0e1424';
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + 40, y + h - 52);
    ctx.lineTo(x + 86, y + h - 20);
    ctx.lineTo(x + 130, y + h - 58);
    ctx.lineTo(x + w, y + h - 26);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
    // Window crossbars.
    ctx.fillStyle = '#241a12';
    ctx.fillRect(x + w / 2 - 4, y, 8, h);
    ctx.fillRect(x, y + h / 2 - 4, w, 8);
    // Moonlight pool on the floor.
    ctx.fillStyle = 'rgba(180, 200, 255, 0.07)';
    ctx.beginPath();
    ctx.moveTo(x + 10, FIELD.floorY);
    ctx.lineTo(x + 60, FIELD.floorY - 130);
    ctx.lineTo(x + 180, FIELD.floorY - 130);
    ctx.lineTo(x + 210, FIELD.floorY);
    ctx.closePath();
    ctx.fill();
  }

  paintClock(state, t) {
    const { ctx } = this;
    const cx = 896;
    const cy = 216;
    const wound = state.flags.clockWound;
    // Wooden case.
    ctx.fillStyle = PALETTE.clockWood;
    roundRect(ctx, 798, 96, 196, 348, 14);
    ctx.fill();
    ctx.fillStyle = '#6e4526';
    roundRect(ctx, 810, 108, 172, 324, 10);
    ctx.fill();
    // Face.
    ctx.fillStyle = PALETTE.clockFace;
    ellipse(ctx, cx, cy, 78, 78);
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 78, 0, Math.PI * 2);
    ctx.stroke();
    // Hour ticks + numerals.
    ctx.fillStyle = PALETTE.clockHand;
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const numerals = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const nx = cx + Math.cos(a) * 60;
      const ny = cy + Math.sin(a) * 60;
      ctx.fillText(numerals[i], nx, ny);
      const tx = cx + Math.cos(a) * 74;
      const ty = cy + Math.sin(a) * 74;
      ctx.fillRect(tx - 1.5, ty - 1.5, 3, 3);
    }
    // Hands.
    const hands = clockHands(wound);
    ctx.strokeStyle = PALETTE.clockHand;
    ctx.lineCap = 'round';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(hands.hour) * 42, cy + Math.sin(hands.hour) * 42);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(hands.minute) * 64, cy + Math.sin(hands.minute) * 64);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brass;
    ellipse(ctx, cx, cy, 6, 6);
    // Pendulum, swinging while the clock runs (frozen mid-swing in shots).
    const swing = wound ? Math.sin(t * 2.2) * 0.28 : Math.sin(0.6) * 0.02;
    const px = cx + Math.sin(swing) * 62;
    const py = 300 + Math.cos(swing) * 62;
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, 300);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brass;
    ellipse(ctx, px, py, 16, 16);
    ctx.fillStyle = PALETTE.brassDark;
    ellipse(ctx, px, py, 9, 9);
    // Winding keyhole glows once oiled.
    if (state.flags.clockOiled && !wound) {
      ctx.fillStyle = 'rgba(255, 210, 122, 0.9)';
      ellipse(ctx, cx, 300, 5, 5);
    }
    // Chime rays when the bell rings.
    if (wound) {
      ctx.strokeStyle = 'rgba(255, 223, 138, 0.5)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2 + t * 0.3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 92, cy + Math.sin(a) * 92);
        ctx.lineTo(cx + Math.cos(a) * 112, cy + Math.sin(a) * 112);
        ctx.stroke();
      }
    }
  }

  paintShelf(state) {
    const { ctx } = this;
    // Shelf + music box, top right.
    ctx.fillStyle = '#3a2818';
    ctx.fillRect(1050, 208, 160, 12);
    ctx.fillStyle = '#6e3a5a';
    roundRect(ctx, 1078, 148, 96, 60, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(1112, 118, 28, 30);
    // Winding crank on top of the music box, drawn in one clean stroke.
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(1126, 118);
    ctx.lineTo(1126, 96);
    ctx.lineTo(1140, 104);
    ctx.stroke();
    ctx.fillStyle = '#ffd27a';
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('♪', 1126, 140);
    // Hanging lantern from the beam.
    const lit = state.flags.won;
    ctx.strokeStyle = '#1a120c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(605, 26);
    ctx.lineTo(605, 66);
    ctx.stroke();
    ctx.fillStyle = lit ? '#ffdf8a' : '#3a3a3a';
    roundRect(ctx, 578, 66, 54, 74, 8);
    ctx.fill();
    ctx.strokeStyle = '#1a120c';
    ctx.lineWidth = 3;
    ctx.strokeRect(578, 66, 54, 74);
    ctx.fillStyle = lit ? '#fff3c0' : '#555';
    ellipse(ctx, 605, 103, 14, 18);
    if (lit) {
      const glow = ctx.createRadialGradient(605, 103, 4, 605, 103, 90);
      glow.addColorStop(0, 'rgba(255, 220, 130, 0.5)');
      glow.addColorStop(1, 'rgba(255, 220, 130, 0)');
      ctx.fillStyle = glow;
      ellipse(ctx, 605, 103, 90, 90);
    }
    // Brass key on its hook beside the clock, until Mira takes it.
    if (!state.inventory.includes('key')) {
      ctx.strokeStyle = PALETTE.brassDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(1038, 306, 8, Math.PI, 0);
      ctx.stroke();
      this.paintKeyShape(1038, 330);
    }
  }

  paintKeyShape(x, y) {
    const { ctx } = this;
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y + 10);
    ctx.lineTo(x, y + 44);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y + 32);
    ctx.lineTo(x + 12, y + 32);
    ctx.moveTo(x, y + 44);
    ctx.lineTo(x + 12, y + 44);
    ctx.stroke();
  }

  paintBench(state) {
    const { ctx } = this;
    // Workbench, bottom left, with tools and the oil can.
    ctx.fillStyle = '#4a2f1c';
    ctx.fillRect(96, 520, 260, 18);
    ctx.fillStyle = '#3a2412';
    ctx.fillRect(108, 538, 14, 58);
    ctx.fillRect(330, 538, 14, 58);
    // Gears and tools scattered on the bench.
    ctx.fillStyle = '#7a7a7a';
    ellipse(ctx, 300, 512, 12, 12);
    ctx.fillStyle = PALETTE.brassDark;
    ellipse(ctx, 300, 512, 5, 5);
    ctx.fillStyle = '#8a6a4a';
    ctx.fillRect(250, 506, 34, 8);
    ctx.fillRect(262, 500, 8, 20);
    // Oil can, until Mira takes it.
    if (!state.inventory.includes('oil')) {
      ctx.fillStyle = PALETTE.brass;
      roundRect(ctx, 140, 470, 62, 50, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.brassDark;
      ctx.fillRect(196, 478, 34, 10);
      ctx.strokeStyle = PALETTE.brassDark;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(228, 482);
      ctx.lineTo(246, 466);
      ctx.stroke();
      ctx.fillStyle = PALETTE.brassDark;
      ellipse(ctx, 171, 466, 8, 6);
    }
    // A small "OIL" tag on the bench.
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `italic 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('oil', 150, 540);
  }

  paintRugAndCat(state, t) {
    const { ctx } = this;
    // Rug.
    ctx.fillStyle = PALETTE.rug;
    ellipse(ctx, 483, 636, 130, 34);
    ctx.strokeStyle = PALETTE.rugEdge;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(483, 636, 130, 34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,150,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(483, 636, 104, 26, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Momo the cat, curled asleep, breathing slow.
    const breathe = 1 + Math.sin(t * 1.1) * 0.03;
    ctx.save();
    ctx.translate(483, 622);
    ctx.scale(breathe, breathe);
    ctx.fillStyle = PALETTE.cat;
    ellipse(ctx, 0, 0, 52, 26);
    ellipse(ctx, -38, -14, 18, 16);
    // Ears.
    ctx.beginPath();
    ctx.moveTo(-52, -26);
    ctx.lineTo(-46, -38);
    ctx.lineTo(-38, -26);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-30, -28);
    ctx.lineTo(-24, -40);
    ctx.lineTo(-16, -28);
    ctx.closePath();
    ctx.fill();
    // Tail curled around.
    ctx.strokeStyle = PALETTE.cat;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(30, 8, 26, -0.6, 1.8);
    ctx.stroke();
    // Closed eye.
    ctx.strokeStyle = '#2e1d16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-38, -12, 5, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.restore();
    // "z z" floating up from the sleeping cat. Kept above y=540 so they
    // never cross the title screen's footer line at y=560.
    ctx.fillStyle = 'rgba(242, 232, 213, 0.75)';
    ctx.font = `bold 16px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('z', 538, 524 + Math.sin(t * 0.9) * 3);
    ctx.font = `bold 12px ${UI_FONT}`;
    ctx.fillText('z', 554, 506 + Math.sin(t * 0.9 + 1) * 3);
  }

  paintFox(state, t) {
    const { ctx } = this;
    const x = 700;
    const y = 566;
    const blink = state.flags.won ? 1 : 0.92 + 0.08 * Math.sin(t * 0.7);
    // Tail, big and curled, copper with a brass tip.
    ctx.strokeStyle = PALETTE.copper;
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x + 34, y - 8, 44, 0.4, 2.6);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.arc(x + 34, y - 8, 44, 2.1, 2.6);
    ctx.stroke();
    // Body, sitting.
    ctx.fillStyle = PALETTE.copper;
    ellipse(ctx, x, y - 52, 46, 58);
    // Chest plate with a gear.
    ctx.fillStyle = '#8a4a2a';
    ellipse(ctx, x, y - 44, 26, 34);
    ctx.fillStyle = PALETTE.brass;
    ellipse(ctx, x, y - 48, 12, 12);
    ctx.fillStyle = '#8a4a2a';
    ellipse(ctx, x, y - 48, 5, 5);
    // Head.
    ctx.fillStyle = PALETTE.copper;
    ellipse(ctx, x, y - 128, 34, 30);
    // Ears, tall and pointed — his silhouette.
    ctx.beginPath();
    ctx.moveTo(x - 30, y - 148);
    ctx.lineTo(x - 24, y - 182);
    ctx.lineTo(x - 6, y - 152);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 6, y - 152);
    ctx.lineTo(x + 24, y - 182);
    ctx.lineTo(x + 30, y - 148);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a1c10';
    ctx.beginPath();
    ctx.moveTo(x - 26, y - 152);
    ctx.lineTo(x - 23, y - 172);
    ctx.lineTo(x - 12, y - 154);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 154);
    ctx.lineTo(x + 23, y - 172);
    ctx.lineTo(x + 26, y - 152);
    ctx.closePath();
    ctx.fill();
    // Muzzle + nose.
    ctx.fillStyle = '#e8c9a8';
    ellipse(ctx, x, y - 112, 18, 12);
    ctx.fillStyle = '#1a0e08';
    ellipse(ctx, x, y - 118, 5, 4);
    // Eyes, glowing amber.
    ctx.fillStyle = PALETTE.foxGlow;
    ellipse(ctx, x - 14, y - 134, 6 * blink, 6);
    ellipse(ctx, x + 14, y - 134, 6 * blink, 6);
    ctx.fillStyle = '#1a0e08';
    ellipse(ctx, x - 14, y - 134, 2.5, 4);
    ellipse(ctx, x + 14, y - 134, 2.5, 4);
    // Little winding key on his back, turning slowly.
    const ka = t * 0.8;
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y - 96);
    ctx.lineTo(x, y - 118);
    ctx.stroke();
    ctx.save();
    ctx.translate(x, y - 122);
    ctx.rotate(ka);
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.moveTo(-14, -6);
    ctx.lineTo(-14, 6);
    ctx.moveTo(14, -6);
    ctx.lineTo(14, 6);
    ctx.stroke();
    ctx.restore();
  }

  paintMira(state, t) {
    const { ctx } = this;
    const m = state.mira;
    const bob = m.walking ? Math.abs(Math.sin(m.bob)) * 4 : Math.sin(t * 1.4) * 1.5;
    const x = m.x;
    const y = m.y - bob;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ellipse(ctx, x, FIELD.floorY + 8, 26, 6);
    // Dress.
    ctx.fillStyle = PALETTE.miraDress;
    ctx.beginPath();
    ctx.moveTo(x - 16, y - 52);
    ctx.lineTo(x + 16, y - 52);
    ctx.lineTo(x + 24, y);
    ctx.lineTo(x - 24, y);
    ctx.closePath();
    ctx.fill();
    // Apron.
    ctx.fillStyle = PALETTE.miraApron;
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 48);
    ctx.lineTo(x + 10, y - 48);
    ctx.lineTo(x + 14, y - 6);
    ctx.lineTo(x - 14, y - 6);
    ctx.closePath();
    ctx.fill();
    // Arms.
    ctx.strokeStyle = '#e8b98a';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    const swing = m.walking ? Math.sin(m.bob) * 8 : 0;
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 48);
    ctx.lineTo(x - 20, y - 26 + swing);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 48);
    ctx.lineTo(x + 20, y - 26 - swing);
    ctx.stroke();
    // Head + hair bun.
    ctx.fillStyle = '#e8b98a';
    ellipse(ctx, x, y - 66, 13, 14);
    ctx.fillStyle = PALETTE.miraHair;
    ellipse(ctx, x, y - 74, 14, 10);
    ellipse(ctx, x, y - 84, 7, 7);
    // Hair ribbon.
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 82);
    ctx.lineTo(x + 6, y - 82);
    ctx.lineTo(x, y - 74);
    ctx.closePath();
    ctx.fill();
    // Walking legs.
    ctx.strokeStyle = '#3a2a3a';
    ctx.lineWidth = 5;
    const leg = m.walking ? Math.sin(m.bob) * 8 : 0;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 4);
    ctx.lineTo(x - 6 + leg, y + 2);
    ctx.moveTo(x + 6, y - 4);
    ctx.lineTo(x + 6 - leg, y + 2);
    ctx.stroke();
  }

  // ---- UI overlays -------------------------------------------------------

  paintHotspotGlow(state, ui) {
    const { ctx } = this;
    if (state.screen !== SCREEN_PLAY) return;
    for (const h of HOTSPOTS) {
      const taken = (h.id === 'oilcan' && state.inventory.includes('oil'))
        || (h.id === 'key' && state.inventory.includes('key'));
      if (taken) continue;
      const hovered = ui.hover && ui.hover.id === h.id;
      const focused = ui.focus && ui.focus.id === h.id;
      if (hovered || focused) {
        ctx.save();
        ctx.strokeStyle = PALETTE.hotspotGlow;
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        roundRect(ctx, h.x - 6, h.y - 6, h.w + 12, h.h + 12, 12);
        ctx.stroke();
        ctx.restore();
      } else if (h.id === 'clock' || h.id === 'fox') {
        // The two story-critical spots breathe gently so a new player sees them.
        ctx.save();
        ctx.globalAlpha = 0.10 + 0.06 * Math.sin(ui.t * 1.6);
        ctx.strokeStyle = PALETTE.hotspotGlow;
        ctx.lineWidth = 2;
        roundRect(ctx, h.x - 4, h.y - 4, h.w + 8, h.h + 8, 12);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  paintInventory(state, ui) {
    const { ctx } = this;
    const strip = INVENTORY.strip;
    ctx.fillStyle = PALETTE.inventoryBg;
    roundRect(ctx, strip.x, strip.y, strip.w, strip.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.inventoryEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, strip.x, strip.y, strip.w, strip.h, 10);
    ctx.stroke();
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `13px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Inventory', strip.x + 14, strip.y + strip.h / 2);
    const items = state.inventory;
    items.forEach((item, i) => {
      const sx = strip.x + 110 + i * (INVENTORY.slot + 8);
      const sy = strip.y + 4;
      const selected = state.selected === item;
      ctx.fillStyle = selected ? '#3a2c14' : '#171008';
      roundRect(ctx, sx, sy, INVENTORY.slot, strip.h - 8, 8);
      ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.selected : PALETTE.inventoryEdge;
      ctx.lineWidth = selected ? 3 : 1.5;
      roundRect(ctx, sx, sy, INVENTORY.slot, strip.h - 8, 8);
      ctx.stroke();
      if (item === 'oil') this.paintOilIcon(sx + 10, sy + 8, 0.62);
      if (item === 'key') this.paintKeyIcon(sx + 10, sy + 6, 0.62);
      ctx.fillStyle = selected ? PALETTE.selected : PALETTE.text;
      ctx.font = `11px ${UI_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(ITEM_LABELS[item], sx + INVENTORY.slot / 2, sy + strip.h - 14);
    });
    if (items.length === 0) {
      ctx.fillStyle = PALETTE.textDim;
      ctx.font = `italic 13px ${UI_FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText('empty — click the oil can and the brass key', strip.x + 110, strip.y + strip.h / 2);
    }
    if (state.selected) {
      ctx.fillStyle = PALETTE.textDim;
      ctx.font = `12px ${UI_FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(`Using: ${ITEM_LABELS[state.selected]} — click the clock`, strip.x + strip.w, strip.y - 8);
    }
  }

  paintOilIcon(x, y, s) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = PALETTE.brass;
    roundRect(ctx, 0, 8, 38, 28, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(34, 14, 18, 6);
    ctx.fillStyle = PALETTE.brassDark;
    ellipse(ctx, 19, 6, 5, 4);
    ctx.restore();
  }

  paintKeyIcon(x, y, s) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(10, 10, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, 19);
    ctx.lineTo(10, 44);
    ctx.moveTo(10, 32);
    ctx.lineTo(20, 32);
    ctx.moveTo(10, 42);
    ctx.lineTo(20, 42);
    ctx.stroke();
    ctx.restore();
  }

  paintDialogue(state, ui) {
    const { ctx } = this;
    const d = state.dialogue;
    if (!d) return;
    if (this.lastDialogue !== d) {
      this.lastDialogue = d;
      this.typed = 0;
    }
    const full = d.text;
    this.typed = Math.min(full.length, this.typed + 1);
    const shown = full.slice(0, this.typed);
    const box = { x: 24, y: 470, w: 620, h: 118 };
    ctx.fillStyle = PALETTE.dialogueBg;
    roundRect(ctx, box.x, box.y, box.w, box.h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.dialogueEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, box.x, box.y, box.w, box.h, 12);
    ctx.stroke();
    const speaker = SPEAKERS[d.speaker] || '';
    if (speaker) {
      ctx.fillStyle = PALETTE.brass;
      ctx.font = `bold 15px ${UI_FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(speaker, box.x + 18, box.y + 28);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `17px ${FONT}`;
    const lines = wrapText(ctx, shown, box.w - 36);
    lines.forEach((line, i) => {
      ctx.fillText(line, box.x + 18, box.y + 54 + i * 24);
    });
    if (this.typed >= full.length) {
      ctx.fillStyle = PALETTE.textDim;
      ctx.font = `12px ${UI_FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText('click to continue ▸', box.x + box.w - 14, box.y + box.h - 12);
    }
  }

  /** The hover label names what will answer back — and what it became. */
  hoverLabelFor(hotspot, state) {
    if (hotspot.id === 'lantern') return state.flags.won ? 'Lantern (lit)' : hotspot.label;
    if (hotspot.id === 'clock') {
      if (state.flags.won) return 'The Great Clock — ringing midnight';
      if (state.flags.clockOiled) return 'The Great Clock — oiled, waiting for the key';
      return hotspot.label;
    }
    return hotspot.label;
  }

  paintHoverLabel(state, ui) {
    const { ctx } = this;
    if (!ui.hover || state.dialogue) return;
    const h = ui.hover;
    const label = this.hoverLabelFor(h, state);
    ctx.font = `14px ${UI_FONT}`;
    const w = ctx.measureText(label).width + 20;
    const x = Math.min(Math.max(ui.mouse.x + 14, 8), FIELD.width - w - 8);
    const y = Math.min(ui.mouse.y - 34, FIELD.height - 34);
    ctx.fillStyle = 'rgba(20, 14, 8, 0.92)';
    roundRect(ctx, x, y, w, 26, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 10, y + 14);
  }

  paintTitle(state) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(16, 10, 6, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.title;
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText(TITLE.game, FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `italic 22px ${FONT}`;
    ctx.fillText(TITLE.tagline, FIELD.width / 2, 296);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `16px ${UI_FONT}`;
    ctx.fillText(TITLE.begin, FIELD.width / 2, 420);
    ctx.font = `14px ${UI_FONT}`;
    ctx.fillText(TITLE.hint, FIELD.width / 2, 452);
    ctx.fillStyle = 'rgba(242, 232, 213, 0.6)';
    ctx.font = `13px ${UI_FONT}`;
    ctx.fillText('A tiny tale of gears, moonlight and one very punctual fox.', FIELD.width / 2, 560);
  }

  paintEnding(state) {
    const { ctx } = this;
    const secs = Math.round((state.winAtMs ?? state.timeMs) / 1000);
    ctx.fillStyle = 'rgba(16, 10, 6, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // The card sits left of the Great Clock so the 12:00 face and the
    // chime rays stay visible beside it.
    const box = { x: 150, y: 190, w: 600, h: 300 };
    ctx.fillStyle = '#241a10';
    roundRect(ctx, box.x, box.y, box.w, box.h, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.dialogueEdge;
    ctx.lineWidth = 3;
    roundRect(ctx, box.x, box.y, box.w, box.h, 16);
    ctx.stroke();
    ctx.textAlign = 'center';
    const cx = box.x + box.w / 2;
    ctx.fillStyle = PALETTE.winGlow;
    ctx.font = `bold 40px ${FONT}`;
    ctx.fillText(ENDING.title, cx, box.y + 66);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `18px ${FONT}`;
    const lines = wrapText(ctx, ENDING.body, box.w - 80);
    lines.forEach((line, i) => {
      ctx.fillText(line, cx, box.y + 118 + i * 28);
    });
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `15px ${UI_FONT}`;
    ctx.fillText(`Solved in ${state.steps} moves · ${secs}s of play`, cx, box.y + 218);
    ctx.fillText(ENDING.again, cx, box.y + 258);
  }
}
