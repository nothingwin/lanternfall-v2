// LANTERNFALL — shots.js
// One clear job: staging the four screenshot scenes. ?shot=1..4 poses the
// game at its peak moments — never the empty opening — so the screenshots
// show the full game at a glance. Play never uses this file.

import { LINES } from './config.js';

// Pose the state for one staged shot. Returns true when n is a real shot.
export function applyShot(s, n) {
  if (n === 1) {
    // Cover: the whole opening scene, dialogue open, two relics in the satchel.
    s.screen = 'play';
    s.dialogue = LINES.intro;
    s.stats.startedAt = Date.now();
    return true;
  }
  if (n === 2) {
    // The drawer stands open, the brass gear gleaming inside it.
    s.screen = 'play';
    s.drawerUnlocked = true;
    s.gearTaken = false;
    if (!s.inventory.includes('brass-gear')) s.inventory.push('brass-gear');
    s.dialogue = LINES.drawerOpen;
    s.stats.startedAt = Date.now() - 34000;
    s.stats.clicks = 5;
    s.stats.itemsUsed = 1;
    return true;
  }
  if (n === 3) {
    // The clock ticks again, gold spills out, the lantern burns in the window.
    s.screen = 'play';
    s.drawerUnlocked = true;
    s.gearTaken = true;
    if (!s.inventory.includes('brass-gear')) s.inventory.push('brass-gear');
    s.clockFixed = true;
    s.clockWound = true;
    s.burst = 0.8;
    s.lanternLit = true;
    s.dialogue = LINES.windowLit;
    s.stats.startedAt = Date.now() - 68000;
    s.stats.clicks = 9;
    s.stats.itemsUsed = 2;
    return true;
  }
  if (n === 4) {
    // Dawn: the win screen with its tally, grade and play-again button.
    s.screen = 'win';
    s.drawerUnlocked = true;
    s.gearTaken = true;
    if (!s.inventory.includes('brass-gear')) s.inventory.push('brass-gear');
    s.clockFixed = true;
    s.clockWound = true;
    s.lanternLit = true;
    s.won = true;
    s.dialogue = LINES.win;
    s.stats.startedAt = Date.now() - 96000;
    s.stats.elapsedMs = 96000;
    s.stats.clicks = 14;
    s.stats.itemsUsed = 4;
    s.grade = 'A';
    return true;
  }
  return false;
}
