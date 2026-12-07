// The Clockmaker's Fox — drawing only: the workshop, its people and its panels,
// painted in code on one canvas. The 1280x720 playfield is scaled to fit the
// window and centred. Nothing here knows the rules; it only paints the state.

import { FIELD, FONT, HOTSPOTS, ITEMS, PALETTE, UI_FONT } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';
export const SCREEN_LATE = 'late';

const STARS = [
  [88, 84], [120, 130], [168, 74], [210, 118], [96, 176], [196, 168], [150, 210], [232, 84], [70, 220],
];
const DIALOGUE = { x: 32, y: 632, w: 848, h: 72 };
const INVENTORY = { x: 904, y: 632, w: 344, h: 72 };

function wrapLines(context, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line === '' ? word : `${line} ${word}`;
    if (context.measureText(next).width <= maxWidth) line = next;
    else {
      if (line !== '') lines.push(line);
      line = word;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function clockHands(state) {
  if (state.flags.wound) return { hour: 0, minute: 0 };
  if (state.clockPose === 'winding') return { hour: 359.5, minute: 354 };
  return { hour: 359, minute: 348 };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function font(size, family) {
    const key = `${size}|${family}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${family}`);
    return fonts.get(key);
  }

  function text(value, x, y, size, color, align, family) {
    context.font = font(size, family || FONT);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function drawOilCan(x, y, s) {
    context.fillStyle = PALETTE.brass;
    roundRect(x, y, 34 * s, 26 * s, 4 * s);
    context.fill();
    context.fillStyle = PALETTE.brassDark;
    context.beginPath();
    context.moveTo(x + 30 * s, y + 6 * s);
    context.lineTo(x + 46 * s, y - 6 * s);
    context.lineTo(x + 50 * s, y - 2 * s);
    context.lineTo(x + 34 * s, y + 12 * s);
    context.closePath();
    context.fill();
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 3 * s;
    context.beginPath();
    context.arc(x + 6 * s, y + 8 * s, 8 * s, Math.PI * 0.6, Math.PI * 1.7);
    context.stroke();
    context.fillStyle = PALETTE.cream;
    context.fillRect(x + 12 * s, y + 4 * s, 10 * s, 5 * s);
  }

  function drawKey(x, y, s) {
    context.strokeStyle = PALETTE.brass;
    context.fillStyle = PALETTE.brass;
    context.lineWidth = 5 * s;
    context.beginPath();
    context.arc(x + 10 * s, y + 10 * s, 9 * s, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.cream;
    context.beginPath();
    context.arc(x + 10 * s, y + 10 * s, 4 * s, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.brass;
    context.fillRect(x + 18 * s, y + 7 * s, 34 * s, 6 * s);
    context.fillRect(x + 44 * s, y + 13 * s, 5 * s, 10 * s);
    context.fillRect(x + 52 * s, y + 13 * s, 5 * s, 8 * s);
  }

  function drawWall(state) {
    context.fillStyle = PALETTE.wall;
    context.fillRect(0, 0, FIELD.width, FIELD.floorY);
    context.fillStyle = PALETTE.wallDark;
    for (let x = 0; x < FIELD.width; x += 96) context.fillRect(x, 0, 3, FIELD.floorY);
    context.fillStyle = PALETTE.floor;
    context.fillRect(0, FIELD.floorY, FIELD.width, FIELD.height - FIELD.floorY);
    context.fillStyle = PALETTE.floorDark;
    for (let y = FIELD.floorY + 24; y < FIELD.height; y += 30) context.fillRect(0, y, FIELD.width, 2);
    // Dust motes drift in the lamplight.
    context.fillStyle = 'rgba(242, 233, 201, 0.35)';
    for (const mote of state.dust) {
      const drift = Math.sin(state.elapsed * 0.4 + mote.x) * 6;
      context.beginPath();
      context.arc(mote.x + drift, mote.y, mote.r, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawWindow() {
    context.fillStyle = PALETTE.night;
    context.fillRect(56, 52, 208, 196);
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(196, 116, 34, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#d9cfa8';
    context.beginPath();
    context.arc(186, 108, 7, 0, Math.PI * 2);
    context.arc(206, 128, 5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.cream;
    for (const star of STARS) {
      context.beginPath();
      context.arc(star[0], star[1], 2, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = '#0d0a14';
    context.beginPath();
    context.moveTo(56, 210);
    context.lineTo(264, 210);
    context.lineTo(264, 248);
    context.lineTo(56, 248);
    context.closePath();
    context.fill();
    context.strokeStyle = PALETTE.woodLight;
    context.lineWidth = 8;
    context.strokeRect(56, 52, 208, 196);
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(160, 52);
    context.lineTo(160, 248);
    context.moveTo(56, 150);
    context.lineTo(264, 150);
    context.stroke();
  }

  function drawLantern(state) {
    const sway = Math.sin(state.elapsed * 0.9) * 6;
    const x = 344 + sway;
    context.strokeStyle = PALETTE.woodLight;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(344, 40);
    context.lineTo(x, 66);
    context.stroke();
    const glow = context.createRadialGradient(x, 120, 6, x, 120, 90);
    glow.addColorStop(0, 'rgba(255, 179, 71, 0.5)');
    glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
    context.fillStyle = glow;
    context.fillRect(x - 90, 30, 180, 180);
    context.fillStyle = PALETTE.ink;
    roundRect(x - 26, 78, 52, 84, 8);
    context.fill();
    context.fillStyle = PALETTE.lampGlow;
    roundRect(x - 18, 88, 36, 56, 6);
    context.fill();
    context.fillStyle = '#fff3c4';
    context.beginPath();
    context.ellipse(x, 116, 7, 16, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 3;
    context.strokeRect(x - 26, 78, 52, 84);
  }

  function drawClock(state) {
    const hands = clockHands(state);
    // Wooden case.
    context.fillStyle = PALETTE.wood;
    roundRect(492, 96, 296, 372, 14);
    context.fill();
    context.fillStyle = PALETTE.woodLight;
    roundRect(506, 110, 268, 200, 10);
    context.fill();
    // Face.
    context.fillStyle = PALETTE.cream;
    context.beginPath();
    context.arc(640, 210, 92, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 5;
    context.beginPath();
    context.arc(640, 210, 92, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = PALETTE.ink;
    for (let tick = 0; tick < 12; tick += 1) {
      const angle = (tick * 30 * Math.PI) / 180;
      const inner = tick % 3 === 0 ? 76 : 82;
      context.beginPath();
      context.moveTo(640 + Math.sin(angle) * inner, 210 - Math.cos(angle) * inner);
      context.lineTo(640 + Math.sin(angle) * 88, 210 - Math.cos(angle) * 88);
      context.lineWidth = tick % 3 === 0 ? 4 : 2;
      context.stroke();
    }
    text('XII', 640, 146, 20, PALETTE.ink, 'center');
    text('III', 706, 216, 20, PALETTE.ink, 'center');
    text('VI', 640, 292, 20, PALETTE.ink, 'center');
    text('IX', 574, 216, 20, PALETTE.ink, 'center');
    // Gears, turning slowly once oiled.
    const spin = state.flags.oiled ? state.elapsed * 0.6 : 0;
    for (const gear of [{ x: 596, y: 356, r: 30 }, { x: 684, y: 356, r: 30 }]) {
      context.fillStyle = PALETTE.brassDark;
      context.beginPath();
      context.arc(gear.x, gear.y, gear.r, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = PALETTE.brass;
      context.lineWidth = 4;
      for (let tooth = 0; tooth < 8; tooth += 1) {
        const angle = spin + (tooth * Math.PI) / 4;
        context.beginPath();
        context.moveTo(gear.x + Math.cos(angle) * (gear.r - 2), gear.y + Math.sin(angle) * (gear.r - 2));
        context.lineTo(gear.x + Math.cos(angle) * (gear.r + 8), gear.y + Math.sin(angle) * (gear.r + 8));
        context.stroke();
      }
      context.fillStyle = PALETTE.cream;
      context.beginPath();
      context.arc(gear.x, gear.y, 7, 0, Math.PI * 2);
      context.fill();
    }
    // Pendulum.
    const swing = Math.sin(state.elapsed * (state.flags.wound ? 2.4 : 1.4)) * 0.16;
    const pivotX = 640;
    const pivotY = 330;
    const bobX = pivotX + Math.sin(swing) * 62;
    const bobY = pivotY + Math.cos(swing) * 62;
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(pivotX, pivotY);
    context.lineTo(bobX, bobY);
    context.stroke();
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(bobX, bobY, 16, 0, Math.PI * 2);
    context.fill();
    // Hands.
    const minuteAngle = (hands.minute * Math.PI) / 180;
    const hourAngle = (hands.hour * Math.PI) / 180;
    context.strokeStyle = PALETTE.ink;
    context.lineCap = 'round';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(640, 210);
    context.lineTo(640 + Math.sin(hourAngle) * 48, 210 - Math.cos(hourAngle) * 48);
    context.stroke();
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(640, 210);
    context.lineTo(640 + Math.sin(minuteAngle) * 76, 210 - Math.cos(minuteAngle) * 76);
    context.stroke();
    context.fillStyle = PALETTE.brassDark;
    context.beginPath();
    context.arc(640, 210, 6, 0, Math.PI * 2);
    context.fill();
    context.lineCap = 'butt';
  }

  function drawBench(state) {
    context.fillStyle = PALETTE.wood;
    context.fillRect(48, 520, 400, 16);
    context.fillStyle = PALETTE.woodDark || PALETTE.wallDark;
    context.fillRect(64, 536, 14, 60);
    context.fillRect(418, 536, 14, 60);
    if (!state.flags.oilTaken) drawOilCan(150, 470, 1.4);
    if (!state.flags.keyTaken) drawKey(312, 474, 1.4);
    // Spare gears and a rag on the bench.
    context.fillStyle = PALETTE.brassDark;
    context.beginPath();
    context.arc(400, 500, 12, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#7a4a6e';
    context.fillRect(220, 500, 52, 12);
  }

  function drawShelf(state) {
    context.fillStyle = PALETTE.wood;
    context.fillRect(980, 196, 220, 12);
    context.fillStyle = PALETTE.woodLight;
    context.fillRect(992, 208, 10, 26);
    context.fillRect(1180, 208, 10, 26);
    // Music box, lid open.
    context.fillStyle = '#5b3a6e';
    roundRect(1010, 150, 96, 46, 6);
    context.fill();
    context.fillStyle = '#7a4a9e';
    context.beginPath();
    context.moveTo(1010, 150);
    context.lineTo(1030, 112);
    context.lineTo(1086, 112);
    context.lineTo(1106, 150);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.brass;
    context.fillRect(1040, 162, 36, 12);
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(1106, 172);
    context.lineTo(1122, 172);
    context.lineTo(1122, 186);
    context.stroke();
    if (state.flags.musicHeard) {
      context.fillStyle = PALETTE.cream;
      text('♪', 1130, 140, 22, PALETTE.cream, 'left');
      text('♫', 1150, 122, 18, PALETTE.cream, 'left');
    }
    // A jar of spare hands on the shelf.
    context.fillStyle = '#2e4a3a';
    roundRect(1140, 158, 40, 38, 6);
    context.fill();
  }

  function drawCat(state) {
    const x = 507;
    const y = 622;
    context.fillStyle = '#5b3a2e';
    context.beginPath();
    context.ellipse(x, y + 12, 78, 16, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.cat;
    context.beginPath();
    context.ellipse(x, y, 52, 22, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(x + 44, y - 14, 15, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(x + 32, y - 24);
    context.lineTo(x + 38, y - 38);
    context.lineTo(x + 46, y - 26);
    context.closePath();
    context.moveTo(x + 48, y - 26);
    context.lineTo(x + 56, y - 38);
    context.lineTo(x + 60, y - 24);
    context.closePath();
    context.fill();
    // Tail curled round her paws.
    context.strokeStyle = PALETTE.cat;
    context.lineWidth = 9;
    context.lineCap = 'round';
    context.beginPath();
    context.arc(x - 30, y + 6, 26, Math.PI * 0.9, Math.PI * 2.1);
    context.stroke();
    context.lineCap = 'butt';
    // Closed, contented eye.
    context.strokeStyle = PALETTE.ink;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x + 46, y - 14, 5, Math.PI * 1.15, Math.PI * 1.85);
    context.stroke();
    if (state.flags.petted > 0) {
      context.fillStyle = '#e8b4b8';
      context.beginPath();
      context.arc(x + 52, y - 8, 4, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawFox(state) {
    const x = 1021;
    const y = 596;
    // Tail, curled round his paws, white tip.
    context.strokeStyle = PALETTE.fox;
    context.lineWidth = 20;
    context.lineCap = 'round';
    context.beginPath();
    context.arc(x - 8, y - 34, 44, Math.PI * 0.15, Math.PI * 1.05);
    context.stroke();
    context.strokeStyle = PALETTE.cream;
    context.lineWidth = 20;
    context.beginPath();
    context.arc(x - 8, y - 34, 44, Math.PI * 0.85, Math.PI * 1.05);
    context.stroke();
    context.lineCap = 'butt';
    // Body.
    context.fillStyle = PALETTE.fox;
    context.beginPath();
    context.ellipse(x, y - 44, 42, 52, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.cream;
    context.beginPath();
    context.ellipse(x, y - 30, 26, 36, 0, 0, Math.PI * 2);
    context.fill();
    // Head.
    context.fillStyle = PALETTE.fox;
    context.beginPath();
    context.arc(x, y - 108, 30, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(x - 26, y - 128);
    context.lineTo(x - 30, y - 158);
    context.lineTo(x - 10, y - 134);
    context.closePath();
    context.moveTo(x + 26, y - 128);
    context.lineTo(x + 30, y - 158);
    context.lineTo(x + 10, y - 134);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.cream;
    context.beginPath();
    context.ellipse(x, y - 94, 16, 12, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.ink;
    context.beginPath();
    context.arc(x - 11, y - 112, 3, 0, Math.PI * 2);
    context.arc(x + 11, y - 112, 3, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(x, y - 96, 4, 0, Math.PI * 2);
    context.fill();
    // The little brass gear on his back — Pip carries the clockmaker's mark.
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(x + 18, y - 62, 10, 0, Math.PI * 2);
    context.stroke();
    for (let spoke = 0; spoke < 4; spoke += 1) {
      const angle = (spoke * Math.PI) / 2 + state.elapsed * 0.2;
      context.beginPath();
      context.moveTo(x + 18 + Math.cos(angle) * 4, y - 62 + Math.sin(angle) * 4);
      context.lineTo(x + 18 + Math.cos(angle) * 12, y - 62 + Math.sin(angle) * 12);
      context.stroke();
    }
  }

  function drawMira(state) {
    const mira = state.mira;
    const x = mira.x;
    const feet = FIELD.floorY;
    const bob = mira.walking ? Math.abs(Math.sin(mira.bob)) * 4 : 0;
    const legSwing = mira.walking ? Math.sin(mira.bob) * 7 : 0;
    // Legs.
    context.strokeStyle = '#3a2a1c';
    context.lineWidth = 7;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x - 6, feet - 34);
    context.lineTo(x - 6 + legSwing, feet);
    context.moveTo(x + 6, feet - 34);
    context.lineTo(x + 6 - legSwing, feet);
    context.stroke();
    context.lineCap = 'butt';
    // Dress.
    context.fillStyle = PALETTE.dress;
    context.beginPath();
    context.moveTo(x - 14, feet - 78 - bob);
    context.lineTo(x + 14, feet - 78 - bob);
    context.lineTo(x + 22, feet - 30);
    context.lineTo(x - 22, feet - 30);
    context.closePath();
    context.fill();
    // Apron.
    context.fillStyle = PALETTE.apron;
    context.beginPath();
    context.moveTo(x - 9, feet - 74 - bob);
    context.lineTo(x + 9, feet - 74 - bob);
    context.lineTo(x + 13, feet - 34);
    context.lineTo(x - 13, feet - 34);
    context.closePath();
    context.fill();
    // Arms.
    context.strokeStyle = '#e8c39a';
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(x - 12, feet - 72 - bob);
    context.lineTo(x - 18, feet - 52 - bob);
    context.moveTo(x + 12, feet - 72 - bob);
    context.lineTo(x + 18, feet - 52 - bob);
    context.stroke();
    // Head and hair.
    context.fillStyle = '#e8c39a';
    context.beginPath();
    context.arc(x, feet - 90 - bob, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#4a2a1a';
    context.beginPath();
    context.arc(x, feet - 94 - bob, 13, Math.PI, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(x + mira.facing * -12, feet - 100 - bob, 7, 0, Math.PI * 2);
    context.fill();
    // A brass hairpin, shaped like a tiny gear.
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(x + mira.facing * 8, feet - 100 - bob, 3, 0, Math.PI * 2);
    context.fill();
  }

  function drawGlints(state, hoverId, focusId) {
    const pulse = 0.45 + 0.35 * Math.sin(state.elapsed * 2.2);
    for (const spot of HOTSPOTS) {
      const cx = spot.rect.x + spot.rect.w / 2;
      const cy = spot.rect.y + spot.rect.h / 2;
      const active = spot.id === hoverId || spot.id === focusId;
      context.fillStyle = `rgba(242, 201, 76, ${active ? 0.95 : pulse * 0.7})`;
      context.beginPath();
      context.arc(cx, cy, active ? 7 : 5, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = `rgba(242, 201, 76, ${active ? 0.9 : 0.35})`;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(cx, cy, active ? 14 : 11, 0, Math.PI * 2);
      context.stroke();
      if (active) {
        context.strokeStyle = 'rgba(247, 239, 220, 0.9)';
        context.lineWidth = 2;
        context.setLineDash([6, 5]);
        context.strokeRect(spot.rect.x - 4, spot.rect.y - 4, spot.rect.w + 8, spot.rect.h + 8);
        context.setLineDash([]);
        context.fillStyle = PALETTE.panel;
        const label = spot.label;
        context.font = font(16, UI_FONT);
        const labelWidth = context.measureText(label).width + 20;
        const labelX = Math.max(8, Math.min(FIELD.width - labelWidth - 8, cx - labelWidth / 2));
        const labelY = Math.max(30, spot.rect.y - 30);
        roundRect(labelX, labelY, labelWidth, 24, 12);
        context.fill();
        context.strokeStyle = PALETTE.panelEdge;
        context.lineWidth = 1;
        roundRect(labelX, labelY, labelWidth, 24, 12);
        context.stroke();
        text(label, labelX + labelWidth / 2, labelY + 17, 16, PALETTE.text, 'center', UI_FONT);
      }
    }
  }

  function drawHud(state, objective) {
    context.fillStyle = 'rgba(13, 10, 20, 0.55)';
    context.fillRect(0, 0, FIELD.width, 44);
    const minutes = Math.floor(state.timeLeft / 60);
    const seconds = Math.floor(state.timeLeft % 60);
    const clockText = state.flags.wound ? '12:00 — midnight!' : `${minutes}:${String(seconds).padStart(2, '0')} to midnight`;
    text(clockText, 24, 30, 22, state.timeLeft <= 30 && !state.flags.wound ? PALETTE.warn : PALETTE.text, 'left', UI_FONT);
    text(objective, FIELD.width / 2, 30, 20, PALETTE.muted, 'center', UI_FONT);
    text('Tab · Enter · R', FIELD.width - 24, 30, 18, PALETTE.muted, 'right', UI_FONT);
  }

  function drawDialogue(state) {
    if (state.dialogue === null) return;
    context.fillStyle = PALETTE.panel;
    roundRect(DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h, 10);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h, 10);
    context.stroke();
    context.font = font(17, UI_FONT);
    const nameWidth = context.measureText(`${state.dialogue.speaker}  `).width;
    text(state.dialogue.speaker, DIALOGUE.x + 18, DIALOGUE.y + 28, 17, PALETTE.brass, 'left', UI_FONT);
    context.font = font(18, FONT);
    const lines = wrapLines(context, state.dialogue.text, DIALOGUE.w - nameWidth - 48);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], DIALOGUE.x + 18 + (index === 0 ? nameWidth : 0), DIALOGUE.y + 28 + index * 22, 18, PALETTE.text, 'left');
    }
  }

  function drawInventory(state) {
    context.fillStyle = PALETTE.panel;
    roundRect(INVENTORY.x, INVENTORY.y, INVENTORY.w, INVENTORY.h, 10);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(INVENTORY.x, INVENTORY.y, INVENTORY.w, INVENTORY.h, 10);
    context.stroke();
    text('Pockets', INVENTORY.x + 16, INVENTORY.y + 28, 15, PALETTE.muted, 'left', UI_FONT);
    for (let slot = 0; slot < 2; slot += 1) {
      const slotX = INVENTORY.x + 92 + slot * 116;
      const slotY = INVENTORY.y + 10;
      context.fillStyle = state.selected === ITEMS[slot === 0 ? 'oil' : 'key'].id ? 'rgba(217, 164, 65, 0.35)' : 'rgba(247, 239, 220, 0.08)';
      roundRect(slotX, slotY, 104, 52, 8);
      context.fill();
      context.strokeStyle = state.selected === ITEMS[slot === 0 ? 'oil' : 'key'].id ? PALETTE.brass : PALETTE.panelEdge;
      context.lineWidth = state.selected !== null && state.selected === ITEMS[slot === 0 ? 'oil' : 'key'].id ? 2 : 1;
      roundRect(slotX, slotY, 104, 52, 8);
      context.stroke();
      const itemId = slot === 0 ? 'oil' : 'key';
      if (state.inventory.indexOf(itemId) !== -1) {
        if (itemId === 'oil') drawOilCan(slotX + 8, slotY + 18, 0.65);
        else drawKey(slotX + 8, slotY + 18, 0.65);
        text(ITEMS[itemId].name, slotX + 50, slotY + 24, 14, PALETTE.text, 'left', UI_FONT);
        text(ITEMS[itemId].blurb, slotX + 50, slotY + 42, 11, PALETTE.muted, 'left', UI_FONT);
      } else {
        text('— empty —', slotX + 52, slotY + 31, 13, PALETTE.muted, 'center', UI_FONT);
      }
    }
  }

  function drawPanel(title, lines, prompt) {
    context.fillStyle = 'rgba(13, 10, 20, 0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const width = 640;
    const height = 150 + lines.length * 30;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, width, height, 14);
    context.fill();
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 2;
    roundRect(x, y, width, height, 14);
    context.stroke();
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 116 + index * 30, 20, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 26, 20, PALETTE.brass, 'center');
  }

  /** Paint one frame: the workshop, then the HUD, dialogue and inventory, then a panel for the screen. */
  function draw(state, screen, best, hoverId, focusId, objective) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawWall(state);
    drawWindow();
    drawLantern(state);
    drawShelf(state);
    drawBench(state);
    drawClock(state);
    drawCat(state);
    drawFox(state);
    drawMira(state);
    if (screen === SCREEN_PLAY) {
      drawGlints(state, hoverId, focusId);
      drawHud(state, objective);
      drawDialogue(state);
      drawInventory(state);
    }
    if (screen === SCREEN_TITLE) {
      drawPanel("The Clockmaker's Fox", ['Two minutes to midnight. The Great Clock has stopped at 11:58.', 'Pip the fox knows the order — oil first, then the brass key.', 'Click a thing to walk to it. Tab cycles, Enter uses, R restarts.'], 'Click or press Enter to begin');
    } else if (screen === SCREEN_END) {
      const left = best === null ? '' : ` — ${best}s to spare`;
      drawPanel('MIDNIGHT', [`The Great Clock strikes twelve, right on time${left}.`, 'Pip bows. Momo purrs. The town breathes again.', `Solved in ${state.steps} steps.`], 'Press R to play again');
    } else if (screen === SCREEN_LATE) {
      drawPanel('Too late…', ['Midnight passed in silence. The Great Clock never woke.', 'The town will wait one more day — but Mira will not.'], 'Press R to try again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
