// LANTERNFALL — state.js
// One clear job: the game's memory. Screens, puzzle flags, inventory,
// dialogue, stats, the best run — and Mira's own memory of the player's
// tries, which the notebook and her sharper second-time lines draw on.
// No drawing and no puzzle rules here — world.js decides what changes,
// this file only holds the result.

import { ITEMS, LINES, OBJECTIVES, FLAME } from './config.js';

export const SCREENS = ['title', 'howto', 'play', 'pause', 'win'];

// A tiny deterministic generator so every run paints the same dust and grain.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function freshState() {
  return {
    screen: 'title',
    prevScreen: 'play',
    // Puzzle flags, in the order the chain solves them.
    drawerUnlocked: false,
    gearTaken: false,
    clockFixed: false,
    clockWound: false,
    lanternLit: false,
    won: false,
    // What Mira is saying right now, and who is speaking.
    dialogue: LINES.intro,
    speaker: 'Mira',
    // Inventory: the two relics the player starts with.
    inventory: ['brass-key', 'glass-lantern'],
    selected: null, // id of the chosen inventory item, or null
    hover: null,    // id of the hotspot under the mouse, or null
    // Mira's memory: wrong item tries per hotspot, and notebook readings.
    // The second wrong try on the same hotspot earns a remembering line.
    wrongTries: {},
    notebookReads: 0,
    // Lantern flame meter (atmosphere only — it never ends the game).
    flame: FLAME.start,
    // Clock hands: they only move once the clock is wound.
    clockAngle: -1.2,
    // Golden burst after winding: 0 = none, 1 = full bloom, fades slowly.
    burst: 0,
    // Play statistics for the win screen.
    stats: { clicks: 0, itemsUsed: 0, startedAt: 0, elapsedMs: 0 },
    grade: '',
    muted: false,
    // Milliseconds the title screen has been alive (drives idle pulsing).
    titleTime: 0,
  };
}

// Which puzzle stage the player is on: 0 drawer, 1 gear, 2 wind, 3 window, 4 won.
export function stageOf(s) {
  if (s.won || s.lanternLit) return 4;
  if (s.clockWound) return 3;
  if (s.clockFixed) return 2;
  if (s.drawerUnlocked) return 1;
  return 0;
}

export function objectiveOf(s) {
  return OBJECTIVES[stageOf(s)];
}

export function addItem(s, id) {
  if (!s.inventory.includes(id)) s.inventory.push(id);
}

export function hasItem(s, id) {
  return s.inventory.includes(id);
}

export function itemName(id) {
  return ITEMS[id] ? ITEMS[id].name : id;
}

// Best run, kept in the browser between visits.
const BEST_KEY = 'lanternfall-best-run-v1';

export function loadBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    const b = JSON.parse(raw);
    if (typeof b.elapsedMs !== 'number' || typeof b.clicks !== 'number') return null;
    return b;
  } catch {
    return null;
  }
}

export function saveBest(stats) {
  try {
    const prev = loadBest();
    if (!prev || stats.elapsedMs < prev.elapsedMs) {
      localStorage.setItem(BEST_KEY, JSON.stringify({
        elapsedMs: stats.elapsedMs,
        clicks: stats.clicks,
        itemsUsed: stats.itemsUsed,
        when: Date.now(),
      }));
      return true;
    }
  } catch { /* storage may be unavailable; the game plays on regardless */ }
  return false;
}

// Grade from play: quick, tidy play earns the brightest mark.
export function gradeOf(stats) {
  const secs = stats.elapsedMs / 1000;
  if (secs <= 75 && stats.clicks <= 16) return 'S';
  if (secs <= 120 && stats.clicks <= 24) return 'A';
  if (secs <= 200) return 'B';
  return 'C';
}
