// LANTERNFALL — input.js
// One clear job: turning mouse and keyboard into game actions. Hover lights
// up what answers back, clicks choose items and hotspots, keys do the same
// without a mouse. It never draws and never decides puzzle rules — it only
// asks world.js to do the work and plays the sound that fits the result.

import { HOTSPOTS } from './config.js';
import { buttonRects, inventorySlots } from './render.js';
import { clickHotspot, clickInventory, startRun, useItemOn } from './world.js';
import { playClick, playChime, playDawn, playSuccess, playTick, playUnlock, playWrong, resumeAudio, setMuted, startMusic } from './audio.js';

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function hotspotAt(x, y) {
  for (const key of Object.keys(HOTSPOTS)) {
    const h = HOTSPOTS[key];
    const dx = x - h.x, dy = y - h.y;
    if (dx * dx + dy * dy <= h.r * h.r) return key;
  }
  return null;
}

function slotAt(s, x, y) {
  for (const slot of inventorySlots(s)) {
    if (inside(slot, x, y)) return slot.id;
  }
  return null;
}

// Play the sound that matches what just changed in the world.
function soundForChange(before, s) {
  if (s.lanternLit && !before.lanternLit) { playDawn(); return; }
  if (s.clockWound && !before.clockWound) { playChime(); return; }
  if (s.clockFixed && !before.clockFixed) { playSuccess(); return; }
  if (s.gearTaken && !before.gearTaken) { playSuccess(); return; }
  if (s.drawerUnlocked && !before.drawerUnlocked) { playUnlock(); return; }
  playTick();
}

function snapshot(s) {
  return {
    drawerUnlocked: s.drawerUnlocked, gearTaken: s.gearTaken,
    clockFixed: s.clockFixed, clockWound: s.clockWound, lanternLit: s.lanternLit,
  };
}

export function attachInput(canvas, s) {
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  };

  canvas.addEventListener('mousemove', (e) => {
    const { x, y } = pos(e);
    s.hover = s.screen === 'play' ? hotspotAt(x, y) : null;
    const overButton = Object.values(buttonRects(s)).some((r) => inside(r, x, y));
    const overSlot = s.screen === 'play' && slotAt(s, x, y) !== null;
    canvas.style.cursor = (s.hover || overButton || overSlot) ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (e) => {
    resumeAudio();
    const { x, y } = pos(e);
    const b = buttonRects(s);

    if (s.screen === 'title') {
      if (inside(b.titlePlay, x, y)) { startRun(s); startMusic(); playClick(); }
      else if (inside(b.titleHow, x, y)) { s.screen = 'howto'; playClick(); }
      return;
    }
    if (s.screen === 'howto') {
      if (inside(b.howBack, x, y)) { s.screen = 'title'; playClick(); }
      return;
    }
    if (s.screen === 'pause') {
      if (inside(b.pauseResume, x, y)) { s.screen = 'play'; playClick(); }
      else if (inside(b.pauseRestart, x, y)) { startRun(s); playClick(); }
      return;
    }
    if (s.screen === 'win') {
      if (inside(b.winAgain, x, y)) { startRun(s); startMusic(); playClick(); }
      return;
    }
    // Screen is 'play' from here on.
    if (inside(b.mute, x, y)) {
      s.muted = !s.muted; setMuted(s.muted); playClick();
      return;
    }
    if (inside(b.pauseBtn, x, y)) { s.screen = 'pause'; playClick(); return; }

    const slot = slotAt(s, x, y);
    if (slot) { clickInventory(s, slot); playClick(); return; }

    const hot = hotspotAt(x, y);
    if (hot) {
      const before = snapshot(s);
      if (s.selected) {
        const ok = useItemOn(s, s.selected, hot);
        s.selected = null;
        if (!ok) playWrong(); else soundForChange(before, s);
      } else {
        clickHotspot(s, hot);
        soundForChange(before, s);
      }
      return;
    }
    // Clicked empty space: put the carried item down.
    if (s.selected) { s.selected = null; playClick(); }
  });

  window.addEventListener('keydown', (e) => {
    resumeAudio();
    if (e.key === 'm' || e.key === 'M') {
      s.muted = !s.muted; setMuted(s.muted); return;
    }
    if (e.key === 'Escape') {
      if (s.screen === 'play') s.screen = 'pause';
      else if (s.screen === 'pause') s.screen = 'play';
      return;
    }
    if (s.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      startRun(s); startMusic(); return;
    }
    if (s.screen !== 'play') return;
    const idx = ['1', '2', '3'].indexOf(e.key);
    if (idx >= 0 && s.inventory[idx]) {
      clickInventory(s, s.inventory[idx]);
      playClick();
    }
  });
}
