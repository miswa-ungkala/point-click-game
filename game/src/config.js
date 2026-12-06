// Every tuning number, colour and hotspot in one place. The scene is a fixed
// 1280x720 logical stage; the renderer scales it to the window, so no rule
// below depends on the screen size.
export const FIELD = { width: 1280, height: 720, floorY: 596 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const WALK_SPEED = 650; // px per second: quick, never leaves you waiting
export const DIALOGUE_TYPE_MS = 14; // ms per letter of the typewriter

export const PALETTE = {
  wall: '#3a2c22',
  wallDark: '#2c211a',
  floor: '#4a3423',
  floorLine: '#3a2818',
  beam: '#241812',
  windowSky: '#1c2a4a',
  moon: '#f4ead0',
  clockWood: '#5a3a22',
  clockFace: '#f2e6c8',
  clockHand: '#241812',
  brass: '#d9a441',
  brassDark: '#9a6f22',
  copper: '#c47b4a',
  foxGlow: '#ffb347',
  miraDress: '#7a4a6e',
  miraApron: '#e8dcc8',
  miraHair: '#2e1d16',
  cat: '#8a7a68',
  rug: '#6e2f2f',
  rugEdge: '#8a4a3a',
  dialogueBg: '#1e150f',
  dialogueEdge: '#d9a441',
  text: '#f2e8d5',
  textDim: '#c9b896',
  hotspotGlow: 'rgba(255, 179, 71, 0.55)',
  inventoryBg: '#241a12',
  inventoryEdge: '#6e5232',
  selected: '#ffd27a',
  title: '#ffd27a',
  winGlow: '#ffdf8a',
};

// Hotspot zones on the stage (x, y, w, h), in draw order (later = on top).
// id, label shown on hover, and the floor x Mira walks to when she uses it.
export const HOTSPOTS = [
  { id: 'window', label: 'Window — the moon over the rooftops', x: 88, y: 92, w: 196, h: 210, walkX: 190 },
  { id: 'musicbox', label: 'Music box', x: 1062, y: 118, w: 132, h: 92, walkX: 1120 },
  { id: 'lantern', label: 'Lantern (unlit)', x: 566, y: 66, w: 78, h: 118, walkX: 605 },
  { id: 'clock', label: 'The Great Clock — stopped at 11:58', x: 798, y: 96, w: 196, h: 348, walkX: 890 },
  { id: 'key', label: 'Brass key', x: 1006, y: 296, w: 64, h: 104, walkX: 1038 },
  { id: 'fox', label: 'Pip, the clockwork fox', x: 626, y: 428, w: 150, h: 168, walkX: 700 },
  { id: 'oilcan', label: 'Oil can', x: 128, y: 452, w: 96, h: 88, walkX: 176 },
  { id: 'cat', label: 'Momo the cat, asleep', x: 408, y: 552, w: 150, h: 88, walkX: 480 },
];

export const INVENTORY = {
  strip: { x: 880, y: 648, w: 380, h: 56 },
  slot: 56,
};

// Where Mira starts, and where the title screen puts her.
export const MIRA_START = { x: 330, y: FIELD.floorY };

export const FONT = '"Georgia", "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
