// LANTERNFALL — world.js
// One clear job: the puzzle rules. What happens when the player clicks a
// hotspot, uses an inventory item on one, or takes the gear. Every outcome
// is decided here and written back into the state; render.js only shows it.

import { LINES, NOTEBOOK, WRONG_AGAIN } from './config.js';
import { addItem, gradeOf, saveBest, stageOf } from './state.js';

// Say something, and remember it as the current dialogue line.
export function say(s, line) {
  s.dialogue = line;
}

// Using an item on a hotspot. Returns true when the item was consumed by
// the puzzle (it stays in the inventory as a keepsake; only the gear moves).
export function useItemOn(s, itemId, hotspotId) {
  s.stats.itemsUsed += 1;
  if (hotspotId === 'drawer' && itemId === 'brass-key') {
    if (s.drawerUnlocked) { say(s, LINES.drawerOpen); return true; }
    s.drawerUnlocked = true;
    s.flame = Math.min(100, s.flame + 14);
    say(s, LINES.drawerOpen);
    return true;
  }
  if (hotspotId === 'clock' && itemId === 'brass-gear') {
    if (!s.drawerUnlocked || !s.gearTaken) { say(s, LINES.clockStopped); return false; }
    if (s.clockFixed) { say(s, LINES.clockFixed); return true; }
    s.clockFixed = true;
    s.flame = Math.min(100, s.flame + 14);
    say(s, LINES.clockFixed);
    return true;
  }
  if (hotspotId === 'window' && itemId === 'glass-lantern') {
    if (!s.clockWound) { say(s, LINES.windowDark); return false; }
    if (s.lanternLit) { say(s, LINES.windowLit); return true; }
    lightLantern(s);
    return true;
  }
  // A wrong pairing. Mira remembers: the second wrong try on the same
  // hotspot gets a sharper line that recalls the first attempt.
  s.wrongTries[hotspotId] = (s.wrongTries[hotspotId] || 0) + 1;
  if (s.wrongTries[hotspotId] >= 2 && WRONG_AGAIN[hotspotId]) {
    say(s, WRONG_AGAIN[hotspotId]);
  } else {
    say(s, LINES.wrongItem);
  }
  return false;
}

// The final step: the lantern burns in the window and dawn arrives.
function lightLantern(s) {
  s.lanternLit = true;
  s.won = true;
  s.flame = 100;
  s.stats.elapsedMs = Date.now() - s.stats.startedAt;
  s.grade = gradeOf(s.stats);
  saveBest(s.stats);
  say(s, LINES.windowLit);
  s.screen = 'win';
}

// Clicking a hotspot with no item chosen: examine it, or advance the chain.
export function clickHotspot(s, hotspotId) {
  if (s.screen !== 'play') return;
  s.stats.clicks += 1;
  if (hotspotId === 'drawer') {
    if (!s.drawerUnlocked) { say(s, LINES.drawerLocked); return; }
    if (!s.gearTaken) {
      s.gearTaken = true;
      addItem(s, 'brass-gear');
      s.flame = Math.min(100, s.flame + 14);
      say(s, LINES.gearTaken);
      return;
    }
    say(s, LINES.drawerOpen);
    return;
  }
  if (hotspotId === 'clock') {
    if (!s.clockFixed) { say(s, LINES.clockStopped); return; }
    if (!s.clockWound) {
      s.clockWound = true;
      s.burst = 1;
      s.flame = Math.min(100, s.flame + 14);
      say(s, LINES.clockWound);
      return;
    }
    say(s, LINES.clockWound);
    return;
  }
  if (hotspotId === 'window') {
    if (s.lanternLit) { say(s, LINES.windowLit); return; }
    say(s, LINES.windowDark);
    return;
  }
  if (hotspotId === 'notebook') {
    // The notebook is Mira's memory on paper: its page is rewritten by the
    // night itself, so each stage reads back what the player has done.
    s.notebookReads += 1;
    say(s, NOTEBOOK[stageOf(s)]);
    return;
  }
}

// Clicking an inventory slot selects the item (click again to put it down).
export function clickInventory(s, itemId) {
  if (s.screen !== 'play') return;
  s.stats.clicks += 1;
  s.selected = s.selected === itemId ? null : itemId;
}

// One frame of world time: flame drains gently, the burst fades, hands turn.
export function tickWorld(s, dtMs) {
  const dt = dtMs / 1000;
  if (s.screen === 'play' || s.screen === 'win') {
    s.flame = Math.max(24, s.flame - 0.12 * dt);
  }
  if (s.burst > 0) s.burst = Math.max(0, s.burst - dt * 0.25);
  if (s.clockWound && s.screen !== 'title') {
    s.clockAngle += dt * 0.25;
  }
  s.titleTime += dtMs;
}

// Start a fresh run from the title or the win screen.
export function startRun(s) {
  const keepMuted = s.muted;
  const fresh = {
    screen: 'play',
    prevScreen: 'play',
    drawerUnlocked: false,
    gearTaken: false,
    clockFixed: false,
    clockWound: false,
    lanternLit: false,
    won: false,
    dialogue: LINES.intro,
    speaker: 'Mira',
    inventory: ['brass-key', 'glass-lantern'],
    selected: null,
    hover: null,
    wrongTries: {},
    notebookReads: 0,
    flame: 88,
    clockAngle: -1.2,
    burst: 0,
    stats: { clicks: 0, itemsUsed: 0, startedAt: Date.now(), elapsedMs: 0 },
    grade: '',
    muted: keepMuted,
    titleTime: 0,
  };
  Object.assign(s, fresh);
}

// What stage the player is on, re-exported for the HUD and the renderer.
export { stageOf };
