// LANTERNFALL — config.js
// One clear job: every fixed number, colour and piece of text the game uses.
// Nothing here moves, ticks or draws; it only names the world so the other
// modules can stay small and readable.

export const VIEW = { width: 1024, height: 640 };
export const HUD_H = 52;          // top bar height
export const INV_Y = 520;         // inventory strip starts here
export const SCENE_TOP = HUD_H;
export const SCENE_BOTTOM = INV_Y;

// Warm lamplight against cold night blue — the whole look of the attic.
export const PALETTE = {
  wallTop: '#5a3d24',
  wallBottom: '#3a2716',
  floorTop: '#6b4a2b',
  floorBottom: '#3c2712',
  nightSky: '#101c3a',
  nightDeep: '#0a1226',
  moon: '#f4e8b8',
  moonGlow: '#ffe9a8',
  brass: '#d9a441',
  brassDark: '#8a5f1c',
  brassLight: '#f2c96b',
  wood: '#7a5230',
  woodDark: '#4c3018',
  rug: '#7e2f2f',
  rugTrim: '#d9a441',
  cream: '#f6ead0',
  ink: '#2a1c10',
  miraDress: '#4a6b8a',
  miraApron: '#e8dcc0',
  miraHair: '#3a2415',
  miraSkin: '#eec39a',
  goldBurst: '#ffd76a',
  hud: '#241608',
  hudText: '#f6ead0',
  bubble: '#fdf6e3',
  bubbleBorder: '#8a5f1c',
  dim: 'rgba(10, 8, 20, 0.55)',
};

// Where the usable hotspots live, in canvas pixels. The notebook is not a
// puzzle gate — it is Mira's memory, re-readable at every stage.
export const HOTSPOTS = {
  clock:  { id: 'clock',  label: 'Grand Clock',  x: 215, y: 205, r: 78 },
  drawer: { id: 'drawer', label: 'Workbench Drawer', x: 775, y: 372, r: 62, labelAbove: true },
  window: { id: 'window', label: 'Round Window', x: 872, y: 148, r: 64 },
  notebook: { id: 'notebook', label: "Mira's Notebook", x: 678, y: 308, r: 34, labelAbove: true },
};

// Inventory objects, in the order they appear on the strip.
export const ITEMS = {
  'brass-key':    { id: 'brass-key',    name: 'Brass Key',    blurb: 'Small, warm, and cut for one lock.' },
  'glass-lantern':{ id: 'glass-lantern',name: 'Glass Lantern',blurb: 'Its flame is the last light in Emberwick.' },
  'brass-gear':   { id: 'brass-gear',   name: 'Brass Gear',   blurb: 'A toothed wheel, sized for the grand clock.' },
};

// Mira's lines, in my own words. Each stage of the puzzle has its own voice.
export const LINES = {
  intro: 'The town lamps are going out one by one. If I can wake the grand clock before the last flame dies, Emberwick will remember how to shine.',
  clockStopped: 'The grand clock has stopped dead. Something inside it is missing — a wheel, I think. Its hands have not moved since dusk.',
  clockFixed: 'The new wheel fits! The clock is whole again. Now give its hands a good turn and let it remember the time.',
  clockWound: 'Listen — it ticks! Golden light is spilling out of the clock like honey. One last step now.',
  drawerLocked: 'Locked tight. The drawer keeps my spare wheels, and the only key that fits is the little brass one on my belt.',
  drawerOpen: 'There it is — a brass gear, still bright after all these years. Take it, and let us put the clock right.',
  gearTaken: 'Gear in hand. The grand clock is waiting on the wall — let us see if this wheel still knows how to turn.',
  windowDark: 'Too dark to see the town through that glass. The lantern must burn bright in the window first.',
  windowLit: 'The lantern burns in the round window! Look — the streets below are waking up, lamp by lamp.',
  wrongItem: 'That does not belong there. Think about what each thing was made for.',
  win: 'Dawn is breaking over Emberwick, and every window answers our light. The last lantern never went out — because we kept it burning.',
};

// What Mira says the second time the same wrong item is tried on the same
// hotspot: she remembers the first attempt, and says so.
export const WRONG_AGAIN = {
  clock: 'You tried that on the clock before — it wants a wheel, not a key. Look for the missing gear.',
  drawer: 'The drawer still only wants its little brass key. You tried that before, remember?',
  window: 'The window wants the lantern — but only once the clock is ticking. You tried; the dark said no.',
  notebook: 'The notebook is for reading, not for that. Its pages keep track of the night.',
};

// The notebook page, one per puzzle stage. It is Mira's memory on paper:
// every stage re-reads it and finds the night's progress written down.
export const NOTEBOOK = [
  'Her notes, in quick pencil: "Drawer — locked tight. Gear — sleeping inside it. Clock — still. The little brass key is on my belt."',
  'The page has a new line: "Drawer — open. Gear — bright and waiting. Clock — still asleep, missing its wheel."',
  'Underlined twice: "Gear — fitted! Clock — whole again. Now it only wants a good turn of its hands."',
  'The newest line is still wet: "Clock — TICKING. Light — spilling gold. One step left: the lantern, in the round window."',
  'The last page, finished at dawn: "Drawer, gear, clock, lantern — all done. Emberwick shines. — M."',
];

// One-line goal shown in the HUD, one per puzzle stage.
export const OBJECTIVES = [
  'Find a way into the locked drawer',
  'Fit the brass gear into the grand clock',
  'Wind the grand clock',
  'Set the lantern burning in the round window',
  'Dawn over Emberwick',
];

// Deterministic seed so dust, grain and screenshots never shift between runs.
export const SEED = 20261207;

// Lantern flame meter: atmosphere only. It never ends the game.
export const FLAME = { start: 88, drainPerSecond: 0.12, floor: 24, stepBonus: 14 };
