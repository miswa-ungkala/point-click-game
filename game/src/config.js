// The Clockmaker's Fox — every tuning number, colour and hotspot in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. All art is drawn by code.

export const FIELD = { width: 1280, height: 720, floorY: 596 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds on the clock when play starts: two minutes to midnight. */
export const MIDNIGHT_SECONDS = 120;

/** How fast Mira walks, in pixels per second. */
export const WALK_SPEED = 300;

/** How close Mira must stand to a hotspot before she uses it. */
export const REACH = 26;

export const MIRA = { height: 108, width: 46 };

export const PALETTE = {
  backdrop: '#0d0a14',
  wall: '#3a2a1c',
  wallDark: '#2e2115',
  floor: '#4a3421',
  floorDark: '#3c2a19',
  wood: '#6b4a2a',
  woodLight: '#8a6238',
  brass: '#d9a441',
  brassDark: '#a67c2e',
  cream: '#f4e8c8',
  ink: '#241a10',
  text: '#f7efdc',
  muted: '#c9b48a',
  night: '#1b2340',
  moon: '#f2e9c9',
  lampGlow: '#ffb347',
  fox: '#e07b39',
  foxDark: '#b85c22',
  cat: '#8d99ae',
  dress: '#7a4a6e',
  apron: '#efe6cf',
  panel: '#241a12',
  panelEdge: '#6b4a2a',
  good: '#9fd68a',
  warn: '#e5534b',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/**
 * The eight things in the workshop Mira can click. `stand` is the floor x she
 * walks to before using it; `rect` is what the mouse, the hover label and the
 * Tab key all read from, so the three always agree.
 */
export const HOTSPOTS = [
  { id: 'window', label: 'Window', rect: { x: 56, y: 52, w: 208, h: 196 }, stand: 160 },
  { id: 'lantern', label: 'Lantern', rect: { x: 296, y: 48, w: 96, h: 128 }, stand: 344 },
  { id: 'clock', label: 'Great Clock', rect: { x: 492, y: 96, w: 296, h: 372 }, stand: 640 },
  { id: 'musicbox', label: 'Music box', rect: { x: 992, y: 104, w: 132, h: 92 }, stand: 1058 },
  { id: 'oilcan', label: 'Oil can', rect: { x: 128, y: 452, w: 96, h: 72 }, stand: 176 },
  { id: 'key', label: 'Brass key', rect: { x: 296, y: 456, w: 96, h: 66 }, stand: 344 },
  { id: 'fox', label: 'Pip the fox', rect: { x: 946, y: 470, w: 150, h: 132 }, stand: 1000 },
  { id: 'cat', label: 'Momo the cat', rect: { x: 448, y: 576, w: 118, h: 62 }, stand: 507 },
];

export const ITEMS = {
  oil: { id: 'oil', name: 'Oil can', blurb: 'clock oil' },
  key: { id: 'key', name: 'Brass key', blurb: 'warm brass' },
};

/** Where the best (fastest) finish is kept between visits (this browser only). */
export const BEST_KEY = 'clockmakers-fox.best-seconds-left';
