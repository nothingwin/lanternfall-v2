// LANTERNFALL — render.js
// One clear job: painting everything. The attic, Mira, the three hotspots,
// the HUD, the inventory strip, the dialogue bubble and every screen — all
// drawn with canvas vectors and gradients, no downloaded art, no web fonts.

import { VIEW, HUD_H, INV_Y, PALETTE, HOTSPOTS, ITEMS, LINES, SEED } from './config.js';
import { objectiveOf, loadBest, mulberry32 } from './state.js';

const rng = mulberry32(SEED);
const DUST = Array.from({ length: 42 }, () => ({
  x: rng() * VIEW.width, y: 60 + rng() * 440, r: 0.8 + rng() * 1.8, p: rng() * 6.28, s: 0.2 + rng() * 0.5,
}));
const GRAIN = Array.from({ length: 260 }, () => ({
  x: rng() * VIEW.width, y: 52 + rng() * 468, a: 0.02 + rng() * 0.05,
}));

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function fmtTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

// Button rectangles, shared with input.js so clicks land where paint is.
export function buttonRects(s) {
  return {
    mute: { x: 928, y: 8, w: 84, h: 36 },
    pauseBtn: { x: 836, y: 8, w: 84, h: 36 },
    titlePlay: { x: 372, y: 452, w: 280, h: 56 },
    titleHow: { x: 372, y: 522, w: 280, h: 48 },
    howBack: { x: 372, y: 540, w: 280, h: 48 },
    pauseResume: { x: 372, y: 300, w: 280, h: 52 },
    pauseRestart: { x: 372, y: 368, w: 280, h: 52 },
    winAgain: { x: 372, y: 520, w: 280, h: 56 },
  };
}

export function inventorySlots(s) {
  return s.inventory.map((id, i) => ({ id, x: 150 + i * 116, y: INV_Y + 14, w: 104, h: 92 }));
}

// ---------------------------------------------------------------- scene

function drawWallAndFloor(ctx) {
  const wall = ctx.createLinearGradient(0, HUD_H, 0, 400);
  wall.addColorStop(0, PALETTE.wallTop); wall.addColorStop(1, PALETTE.wallBottom);
  ctx.fillStyle = wall; ctx.fillRect(0, HUD_H, VIEW.width, 348);
  // Wall planks.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
  for (let y = 96; y < 400; y += 52) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW.width, y); ctx.stroke(); }
  // Roof beams.
  ctx.fillStyle = '#2e1d0e';
  ctx.beginPath(); ctx.moveTo(0, HUD_H); ctx.lineTo(300, HUD_H); ctx.lineTo(180, 150); ctx.lineTo(0, 150); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(VIEW.width, HUD_H); ctx.lineTo(724, HUD_H); ctx.lineTo(844, 150); ctx.lineTo(VIEW.width, 150); ctx.closePath(); ctx.fill();
  // Framed clock-face portraits on the once-empty mid-wall: the attic is a
  // clockmaker's attic, and the wall itself now says so.
  for (const px of [392, 492, 592]) {
    ctx.fillStyle = '#2e1d0e'; rr(ctx, px - 26, 118, 52, 64, 6); ctx.fill();
    ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = 2; rr(ctx, px - 26, 118, 52, 64, 6); ctx.stroke();
    ctx.fillStyle = PALETTE.brass; ctx.beginPath(); ctx.arc(px, 144, 17, 0, 6.29); ctx.fill();
    ctx.fillStyle = PALETTE.cream; ctx.beginPath(); ctx.arc(px, 144, 13, 0, 6.29); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(px, 144); ctx.lineTo(px + 7, 139); ctx.moveTo(px, 144); ctx.lineTo(px - 3, 135); ctx.stroke();
    ctx.fillStyle = '#d9c9a3'; ctx.fillRect(px - 8, 162, 16, 10);
  }
  // Cobweb in the top-left corner, two arcs of thread and a radial fan.
  ctx.strokeStyle = 'rgba(230,220,200,0.28)'; ctx.lineWidth = 1;
  for (const r of [22, 40, 58]) { ctx.beginPath(); ctx.arc(0, HUD_H, r, 0, 1.35); ctx.stroke(); }
  for (let i = 0; i <= 4; i++) {
    const a = (i / 4) * 1.35;
    ctx.beginPath(); ctx.moveTo(0, HUD_H); ctx.lineTo(Math.cos(a) * 62, HUD_H + Math.sin(a) * 62); ctx.stroke();
  }
  // A shaft of cold light falling from the round window toward the bench.
  ctx.fillStyle = 'rgba(170,195,255,0.07)';
  ctx.beginPath(); ctx.moveTo(820, 120); ctx.lineTo(920, 96); ctx.lineTo(800, 330); ctx.lineTo(716, 330); ctx.closePath(); ctx.fill();
  // Floor.
  const fl = ctx.createLinearGradient(0, 400, 0, INV_Y);
  fl.addColorStop(0, PALETTE.floorTop); fl.addColorStop(1, PALETTE.floorBottom);
  ctx.fillStyle = fl; ctx.fillRect(0, 400, VIEW.width, INV_Y - 400);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  for (let x = 0; x < VIEW.width; x += 86) { ctx.beginPath(); ctx.moveTo(x, 400); ctx.lineTo(x - 24, INV_Y); ctx.stroke(); }
  // Rug under Mira, just above the dialogue bar.
  ctx.fillStyle = PALETTE.rug; rr(ctx, 380, 414, 300, 26, 8); ctx.fill();
  ctx.strokeStyle = PALETTE.rugTrim; ctx.lineWidth = 2; rr(ctx, 390, 419, 280, 16, 6); ctx.stroke();
  ctx.fillStyle = 'rgba(217,164,65,0.5)';
  ctx.beginPath(); ctx.arc(500, 427, 7, 0, 6.29); ctx.fill();
  // The warm pool of lamplight the whole scene gathers around: centred on
  // Mira, it kills the dead brown the wall used to show in the middle.
  const pool = ctx.createRadialGradient(500, 380, 30, 500, 380, 270);
  pool.addColorStop(0, 'rgba(255,214,106,0.16)'); pool.addColorStop(1, 'rgba(255,214,106,0)');
  ctx.fillStyle = pool; ctx.fillRect(200, 90, 640, 430);
  // A hanging lantern on a chain from the top beam, glowing over the rug.
  ctx.strokeStyle = '#1c1108'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(648, HUD_H); ctx.lineTo(648, 118); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,214,106,0.20)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(642, HUD_H + 8); ctx.lineTo(642, 112); ctx.moveTo(654, HUD_H + 8); ctx.lineTo(654, 112); ctx.stroke();
  drawLanternIcon(ctx, 648, 138, 1.05, true);
}

function drawShelves(ctx) {
  // Left shelf, crowded with clocks of every size — the premise of the
  // attic, visible at a glance — plus a little brass bell at the end.
  ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(24, 300, 196, 10);
  ctx.fillStyle = PALETTE.wood; ctx.fillRect(24, 296, 196, 6);
  const shelfClocks = [[46, 283, 13], [78, 288, 9], [106, 280, 15], [138, 289, 8], [164, 284, 12], [192, 290, 7]];
  for (const [x, y, r] of shelfClocks) {
    ctx.fillStyle = PALETTE.brassDark; ctx.fillRect(x - 3, y + r - 2, 6, 300 - y - r + 2);
    ctx.fillStyle = PALETTE.brass; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
    ctx.fillStyle = PALETTE.cream; ctx.beginPath(); ctx.arc(x, y, r * 0.68, 0, 6.29); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + r * 0.4, y - r * 0.3); ctx.moveTo(x, y); ctx.lineTo(x - r * 0.15, y - r * 0.55); ctx.stroke();
  }
  ctx.fillStyle = PALETTE.brassLight;
  ctx.beginPath(); ctx.moveTo(208, 296); ctx.arc(208, 290, 7, 3.14, 0); ctx.lineTo(215, 296); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.brassDark; ctx.beginPath(); ctx.arc(208, 297, 2.4, 0, 6.29); ctx.fill();
  // Upper-left shelf: three more clocks above, so the corner is not bare.
  ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(24, 208, 130, 8);
  ctx.fillStyle = PALETTE.wood; ctx.fillRect(24, 204, 130, 5);
  for (const [x, y, r] of [[50, 190, 12], [88, 194, 9], [122, 189, 13]]) {
    ctx.fillStyle = PALETTE.brass; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
    ctx.fillStyle = PALETTE.cream; ctx.beginPath(); ctx.arc(x, y, r * 0.68, 0, 6.29); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - r * 0.6); ctx.moveTo(x, y); ctx.lineTo(x + r * 0.5, y + r * 0.2); ctx.stroke();
  }
  // Right shelf of jars, books and a lit candle.
  ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(872, 296, 136, 10);
  ctx.fillStyle = '#7a4a6e'; ctx.fillRect(884, 262, 16, 34);
  ctx.fillStyle = '#4a6b5a'; ctx.fillRect(904, 266, 16, 30);
  ctx.fillStyle = '#8a6d3b'; ctx.fillRect(924, 258, 16, 38);
  ctx.fillStyle = '#5a3a6e'; ctx.fillRect(944, 268, 13, 28);
  // Two glass jars with pale contents.
  for (const jx of [966, 988]) {
    ctx.fillStyle = 'rgba(207,224,234,0.55)'; rr(ctx, jx, 272, 15, 24, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,106,0.5)'; ctx.fillRect(jx + 2, 284, 11, 10);
    ctx.fillStyle = PALETTE.brassDark; ctx.fillRect(jx - 1, 268, 17, 5);
  }
  // Candle with a living flame at the shelf's end.
  ctx.fillStyle = PALETTE.cream; ctx.fillRect(1000 - 4, 276, 8, 20);
  ctx.fillStyle = '#ff9d2e'; ctx.beginPath(); ctx.ellipse(1000, 268, 3.4, 6.5, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.ellipse(1000, 270, 1.6, 3.4, 0, 0, 6.29); ctx.fill();
}

function drawWindow(ctx, s, t) {
  const w = HOTSPOTS.window;
  const glow = ctx.createRadialGradient(w.x, w.y, 8, w.x, w.y, 130);
  if (s.lanternLit) { glow.addColorStop(0, 'rgba(255,214,106,0.85)'); glow.addColorStop(1, 'rgba(255,214,106,0)'); }
  else { glow.addColorStop(0, 'rgba(150,180,255,0.20)'); glow.addColorStop(1, 'rgba(150,180,255,0)'); }
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(w.x, w.y, 130, 0, 6.29); ctx.fill();
  // Sky inside the round window, clipped to the glass so the town lives
  // inside the circle instead of floating over the wall.
  ctx.save();
  ctx.beginPath(); ctx.arc(w.x, w.y, w.r - 6, 0, 6.29); ctx.clip();
  const sky = ctx.createLinearGradient(w.x, w.y - w.r, w.x, w.y + w.r);
  sky.addColorStop(0, s.lanternLit ? '#f2b25c' : PALETTE.nightSky);
  sky.addColorStop(1, s.lanternLit ? '#f7d98a' : PALETTE.nightDeep);
  ctx.fillStyle = sky; ctx.fillRect(w.x - w.r, w.y - w.r, w.r * 2, w.r * 2);
  // Moon with a soft halo.
  ctx.fillStyle = 'rgba(244,232,184,0.30)'; ctx.beginPath(); ctx.arc(w.x - 20, w.y - 24, 21, 0, 6.29); ctx.fill();
  ctx.fillStyle = PALETTE.moon; ctx.beginPath(); ctx.arc(w.x - 20, w.y - 24, 13, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(180,170,140,0.5)'; ctx.beginPath(); ctx.arc(w.x - 24, w.y - 28, 3, 0, 6.29); ctx.fill();
  // A town of rooftops and chimneys along the bottom of the glass.
  ctx.fillStyle = s.lanternLit ? '#4a2c1c' : '#24355f';
  const roofs = [[-56, 26, 30, 6], [-24, 18, 26, 4], [4, 30, 24, 5], [30, 22, 30, 7]];
  for (const [dx, dy, rw, ch] of roofs) {
    ctx.fillRect(w.x + dx, w.y + dy, rw, w.r);
    ctx.beginPath(); ctx.moveTo(w.x + dx - 3, w.y + dy); ctx.lineTo(w.x + dx + rw / 2, w.y + dy - 10); ctx.lineTo(w.x + dx + rw + 3, w.y + dy); ctx.closePath(); ctx.fill();
    ctx.fillRect(w.x + dx + rw - 10, w.y + dy - 16, 5, ch + 4);
  }
  // Lit windows in the town: a few embers before the lantern, a street
  // waking up after it.
  ctx.fillStyle = '#ffd76a';
  const embers = [[-46, 36], [-16, 30], [8, 42], [38, 34]];
  const awake = [[-46, 36], [-34, 48], [-16, 30], [-4, 50], [8, 42], [20, 36], [38, 34], [46, 48], [-52, 52], [28, 52]];
  for (const [dx, dy] of (s.lanternLit ? awake : embers)) ctx.fillRect(w.x + dx, w.y + dy, 4, 5);
  ctx.restore();
  // Brass frame and ONE thin vertical bar — a window, never a target.
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(w.x, w.y - w.r + 4); ctx.lineTo(w.x, w.y + w.r - 4); ctx.stroke();
  ctx.fillStyle = PALETTE.brassLight; ctx.beginPath(); ctx.arc(w.x, w.y, 3.5, 0, 6.29); ctx.fill();
  // The lit lantern hanging in the window.
  if (s.lanternLit) drawLanternIcon(ctx, w.x, w.y + 6, 1.15, true);
}

function drawClock(ctx, s, t) {
  const c = HOTSPOTS.clock;
  const glow = ctx.createRadialGradient(c.x, c.y, 20, c.x, c.y, 130);
  glow.addColorStop(0, s.clockWound ? 'rgba(255,214,106,0.55)' : 'rgba(255,214,106,0.16)');
  glow.addColorStop(1, 'rgba(255,214,106,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(c.x, c.y, 130, 0, 6.29); ctx.fill();
  // Case and face.
  ctx.fillStyle = PALETTE.brassDark; rr(ctx, c.x - 62, c.y - 96, 124, 192, 14); ctx.fill();
  ctx.fillStyle = PALETTE.brass; ctx.beginPath(); ctx.arc(c.x, c.y - 8, 58, 0, 6.29); ctx.fill();
  ctx.fillStyle = PALETTE.cream; ctx.beginPath(); ctx.arc(c.x, c.y - 8, 50, 0, 6.29); ctx.fill();
  // Roman numerals.
  ctx.fillStyle = PALETTE.ink; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const nums = ['XII', 'III', 'VI', 'IX'];
  const pos = [[0, -38], [38, 0], [0, 38], [-38, 0]];
  nums.forEach((n, i) => ctx.fillText(n, c.x + pos[i][0], c.y - 8 + pos[i][1]));
  // Missing gear: an empty socket until fixed.
  if (!s.clockFixed) {
    ctx.fillStyle = '#3a2a18'; ctx.beginPath(); ctx.arc(c.x, c.y - 8, 13, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#8a5f1c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(c.x, c.y - 8, 13, 0, 6.29); ctx.stroke();
  }
  // Hands.
  const a = s.clockAngle;
  ctx.strokeStyle = PALETTE.ink; ctx.lineCap = 'round';
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(c.x, c.y - 8); ctx.lineTo(c.x + Math.cos(a) * 30, c.y - 8 + Math.sin(a) * 30); ctx.stroke();
  ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(c.x, c.y - 8); ctx.lineTo(c.x + Math.cos(a + 1.1) * 42, c.y - 8 + Math.sin(a + 1.1) * 42); ctx.stroke();
  ctx.fillStyle = PALETTE.brassDark; ctx.beginPath(); ctx.arc(c.x, c.y - 8, 5, 0, 6.29); ctx.fill();
  // Pendulum, swinging once wound.
  const swing = s.clockWound ? Math.sin(t * 2.2) * 0.35 : 0;
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(c.x, c.y + 52); ctx.lineTo(c.x + Math.sin(swing) * 26, c.y + 84); ctx.stroke();
  ctx.fillStyle = PALETTE.brassLight; ctx.beginPath(); ctx.arc(c.x + Math.sin(swing) * 26, c.y + 86, 9, 0, 6.29); ctx.fill();
  // Winding keyhole glint when fixed but not wound.
  if (s.clockFixed && !s.clockWound) {
    ctx.fillStyle = '#fff2b0'; ctx.beginPath(); ctx.arc(c.x, c.y + 66, 3 + Math.sin(t * 4) * 1.2, 0, 6.29); ctx.fill();
  }
}

// The notebook, drawn where its hotspot lives: open pages on the bench,
// a pencil resting across them, more lines filled in as the night goes on.
function drawNotebook(ctx, s) {
  const n = HOTSPOTS.notebook;
  ctx.save();
  ctx.translate(n.x, n.y);
  ctx.rotate(-0.05);
  // Cover peeking out under the pages.
  ctx.fillStyle = '#5a2e35'; rr(ctx, -32, -19, 64, 38, 4); ctx.fill();
  // Two open pages.
  ctx.fillStyle = PALETTE.cream; rr(ctx, -29, -16, 28, 32, 3); ctx.fill(); rr(ctx, 1, -16, 28, 32, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(138,95,28,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 16); ctx.stroke();
  // Pencil lines: the left page is full; the right page fills with the
  // night's progress, one line per stage the player has reached.
  ctx.strokeStyle = 'rgba(42,28,16,0.55)';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-25, -9 + i * 7); ctx.lineTo(-5, -9 + i * 7); ctx.stroke(); }
  const stage = s.won ? 4 : s.clockWound ? 3 : s.clockFixed ? 2 : s.drawerUnlocked ? 1 : 0;
  for (let i = 0; i <= stage; i++) { ctx.beginPath(); ctx.moveTo(5, -9 + i * 7); ctx.lineTo(25, -9 + i * 7); ctx.stroke(); }
  // A stub of pencil across the right page.
  ctx.save(); ctx.translate(14, 8); ctx.rotate(0.5);
  ctx.fillStyle = '#d9a441'; ctx.fillRect(-14, -2, 24, 4);
  ctx.fillStyle = PALETTE.cream; ctx.beginPath(); ctx.moveTo(10, -2); ctx.lineTo(16, 0); ctx.lineTo(10, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.ink; ctx.beginPath(); ctx.moveTo(14.5, -0.8); ctx.lineTo(16, 0); ctx.lineTo(14.5, 0.8); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawBench(ctx, s, t) {
  // Workbench with the drawer.
  ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(640, 330, 300, 14);
  ctx.fillStyle = PALETTE.wood; ctx.fillRect(640, 326, 300, 8);
  ctx.fillStyle = '#5a3a20'; ctx.fillRect(656, 344, 12, 84); ctx.fillRect(912, 344, 12, 84);
  // Tools scattered on the bench, right of the notebook.
  ctx.strokeStyle = '#c8c8c8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(726, 320); ctx.lineTo(756, 320); ctx.stroke();
  ctx.fillStyle = '#8a5f1c'; ctx.fillRect(758, 314, 20, 8);
  // Mira's notebook lies open on the bench: two cream pages, a brass clasp
  // and pencil lines that stand for the night's notes.
  drawNotebook(ctx, s);
  // The drawer itself.
  const d = HOTSPOTS.drawer;
  ctx.fillStyle = s.drawerUnlocked ? '#8a6a42' : PALETTE.wood;
  rr(ctx, d.x - 52, d.y - 34, 104, 68, 6); ctx.fill();
  ctx.strokeStyle = '#2e1d0e'; ctx.lineWidth = 2; rr(ctx, d.x - 52, d.y - 34, 104, 68, 6); ctx.stroke();
  if (s.drawerUnlocked) {
    // Open drawer: dark inside; the brass gear rests in it until taken,
    // then a folded cloth is what remains — no empty black box.
    ctx.fillStyle = '#1c1208'; rr(ctx, d.x - 44, d.y - 26, 88, 40, 4); ctx.fill();
    if (!s.gearTaken) drawGearIcon(ctx, d.x, d.y - 6, 1.25, t);
    else {
      ctx.fillStyle = '#a8433a'; rr(ctx, d.x - 30, d.y - 20, 60, 26, 4); ctx.fill();
      ctx.fillStyle = '#c25a4e'; rr(ctx, d.x - 30, d.y - 20, 60, 9, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(42,28,16,0.6)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(d.x - 10, d.y - 20); ctx.lineTo(d.x - 10, d.y + 6); ctx.moveTo(d.x + 12, d.y - 20); ctx.lineTo(d.x + 12, d.y + 6); ctx.stroke();
    }
    ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(d.x - 52, d.y + 14, 104, 8);
  } else {
    // Keyhole and lock plate.
    ctx.fillStyle = PALETTE.brass; ctx.beginPath(); ctx.arc(d.x, d.y, 10, 0, 6.29); ctx.fill();
    ctx.fillStyle = PALETTE.ink; ctx.beginPath(); ctx.arc(d.x, d.y, 4, 0, 6.29); ctx.fill();
    ctx.fillRect(d.x - 1.5, d.y, 3, 7);
  }
  // Brass handle.
  ctx.strokeStyle = PALETTE.brassLight; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(d.x, d.y + 22, 9, 0, 3.14); ctx.stroke();
}

// Mira, the young clockmaker — storybook figure, drawn in vectors.
// She is drawn at 1.6 scale so her silhouette — bun, brass pin, apron,
// raised arms when she celebrates — reads at contact-sheet size.
function drawMira(ctx, s, t) {
  const x = 500, y = 430; // feet
  const bob = s.clockWound ? Math.sin(t * 3) * 3 : Math.sin(t * 1.4) * 1.5;
  const celebrate = s.clockWound;
  // Soft shadow grounding her on the rug.
  ctx.fillStyle = 'rgba(20,10,4,0.35)';
  ctx.beginPath(); ctx.ellipse(x, 436, 62, 9, 0, 0, 6.29); ctx.fill();
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(1.6, 1.6);
  // Skirt and dress.
  ctx.fillStyle = PALETTE.miraDress;
  ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-20, -96); ctx.lineTo(20, -96); ctx.lineTo(34, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.moveTo(-12, -96); ctx.lineTo(-6, 0); ctx.lineTo(4, 0); ctx.lineTo(10, -96); ctx.closePath(); ctx.fill();
  // Apron.
  ctx.fillStyle = PALETTE.miraApron;
  ctx.beginPath(); ctx.moveTo(-18, -92); ctx.lineTo(18, -92); ctx.lineTo(12, -18); ctx.lineTo(-12, -18); ctx.closePath(); ctx.fill();
  // Arms: raised in celebration when the clock ticks again.
  ctx.strokeStyle = PALETTE.miraSkin; ctx.lineWidth = 9; ctx.lineCap = 'round';
  if (celebrate) {
    ctx.beginPath(); ctx.moveTo(-16, -88); ctx.lineTo(-34, -128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, -88); ctx.lineTo(34, -128); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(-16, -88); ctx.lineTo(-26, -52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, -88); ctx.lineTo(26, -52); ctx.stroke();
  }
  // Head and hair.
  ctx.fillStyle = PALETTE.miraSkin; ctx.beginPath(); ctx.arc(0, -122, 20, 0, 6.29); ctx.fill();
  ctx.fillStyle = PALETTE.miraHair;
  ctx.beginPath(); ctx.arc(0, -126, 21, 3.4, 6.0); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -142, 12, 0, 6.29); ctx.fill(); // bun
  ctx.fillStyle = PALETTE.brass; ctx.beginPath(); ctx.arc(0, -142, 4, 0, 6.29); ctx.fill(); // hair pin
  // Face: eyes, smile.
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath(); ctx.arc(-7, -122, 2, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(7, -122, 2, 0, 6.29); ctx.fill();
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, -114, 6, 0.15, 2.99); ctx.stroke();
  // Rosy cheeks.
  ctx.fillStyle = 'rgba(220,120,110,0.45)';
  ctx.beginPath(); ctx.arc(-12, -114, 4, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(12, -114, 4, 0, 6.29); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- items

export function drawGearIcon(ctx, x, y, sc, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  ctx.fillStyle = PALETTE.brass;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283 + (t ? t * 0.4 : 0);
    ctx.save(); ctx.rotate(a); ctx.fillRect(-2.5, -19, 5, 8); ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, 14, 0, 6.29); ctx.fill();
  ctx.fillStyle = PALETTE.brassDark; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 6.29); ctx.fill();
  ctx.restore();
}

export function drawLanternIcon(ctx, x, y, sc, lit) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  if (lit) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    g.addColorStop(0, 'rgba(255,214,106,0.9)'); g.addColorStop(1, 'rgba(255,214,106,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 6.29); ctx.fill();
  }
  ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, -14, 5, 3.14, 0); ctx.stroke();
  ctx.fillStyle = lit ? '#ffe9a8' : '#cfe0ea';
  rr(ctx, -11, -10, 22, 24, 4); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; rr(ctx, -11, -10, 22, 24, 4); ctx.stroke();
  ctx.fillStyle = PALETTE.brass; ctx.fillRect(-13, -13, 26, 4); ctx.fillRect(-13, 14, 26, 4);
  ctx.restore();
}

export function drawKeyIcon(ctx, x, y, sc) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.rotate(-0.6);
  ctx.strokeStyle = PALETTE.brassLight; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-12, 0, 8, 0, 6.29); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(16, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(10, 7); ctx.moveTo(15, 0); ctx.lineTo(15, 7); ctx.stroke();
  ctx.restore();
}

function drawItemIcon(ctx, id, x, y, sc, t) {
  if (id === 'brass-key') drawKeyIcon(ctx, x, y, sc);
  else if (id === 'glass-lantern') drawLanternIcon(ctx, x, y, sc, false);
  else if (id === 'brass-gear') drawGearIcon(ctx, x, y, sc, t);
}

// ---------------------------------------------------------------- overlays

function drawHotspotGlow(ctx, s, t) {
  for (const key of Object.keys(HOTSPOTS)) {
    const h = HOTSPOTS[key];
    const isHover = s.hover === key;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.6 + h.x);
    // No dashed UI rings: each hotspot glows from inside the scene, a soft
    // pool of lamplight that breathes gently and brightens under the mouse.
    const r = h.r * (isHover ? 1.5 : 1.25) + pulse * 5;
    const glow = ctx.createRadialGradient(h.x, h.y, 4, h.x, h.y, r);
    const a = isHover ? 0.55 : 0.22 + pulse * 0.10;
    glow.addColorStop(0, `rgba(255, 214, 106, ${a})`);
    glow.addColorStop(1, 'rgba(255, 214, 106, 0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(h.x, h.y, r, 0, 6.29); ctx.fill();
    // Label pill, anchored to the object. When an item is carried and this
    // hotspot is hovered, the pill says what the click will do — the
    // cursor answers back before the player commits.
    let label = h.label;
    if (isHover && s.selected) label = 'Use ' + ITEMS[s.selected].name + ' on ' + h.label;
    ctx.font = 'bold 15px Verdana, sans-serif';
    const w = ctx.measureText(label).width + 20;
    const lx = Math.min(Math.max(h.x - w / 2, 8), VIEW.width - w - 8);
    const ly = h.labelAbove ? h.y - h.r - 34 : h.y + h.r - 2;
    ctx.fillStyle = isHover ? 'rgba(58, 36, 10, 0.92)' : 'rgba(20, 12, 4, 0.82)';
    rr(ctx, lx, ly, w, 25, 12); ctx.fill();
    if (isHover) { ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 1.5; rr(ctx, lx, ly, w, 25, 12); ctx.stroke(); }
    ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, lx + w / 2, ly + 13.5);
  }
}

function drawHUD(ctx, s) {
  ctx.fillStyle = PALETTE.hud; ctx.fillRect(0, 0, VIEW.width, HUD_H);
  ctx.fillStyle = PALETTE.hudText; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('LANTERNFALL', 18, HUD_H / 2 + 1);
  ctx.font = '15px Verdana, sans-serif';
  ctx.fillStyle = '#d9c9a3';
  ctx.fillText('Goal: ' + objectiveOf(s), 210, HUD_H / 2 + 1);
  // Flame meter.
  ctx.fillStyle = '#3a2a18'; rr(ctx, 640, 16, 150, 20, 10); ctx.fill();
  ctx.fillStyle = '#ff9d2e'; rr(ctx, 642, 18, 146 * (s.flame / 100), 16, 8); ctx.fill();
  ctx.fillStyle = PALETTE.hudText; ctx.font = 'bold 12px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('LANTERN ' + Math.round(s.flame) + '%', 715, 26);
  // Buttons.
  const b = buttonRects(s);
  const btns = [['pauseBtn', 'II Pause'], ['mute', s.muted ? 'Muted' : 'Sound']];
  for (const [key, label] of btns) {
    const r = b[key];
    ctx.fillStyle = '#4a3418'; rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 1.5; rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke();
    ctx.fillStyle = PALETTE.hudText; ctx.font = 'bold 14px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
  }
}

function drawInventory(ctx, s, t) {
  ctx.fillStyle = '#1d1206'; ctx.fillRect(0, INV_Y, VIEW.width, VIEW.height - INV_Y);
  ctx.fillStyle = '#3a2a18'; ctx.fillRect(0, INV_Y, VIEW.width, 3);
  ctx.fillStyle = PALETTE.hudText; ctx.font = 'bold 15px Verdana, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('Satchel', 18, INV_Y + 26);
  ctx.font = '13px Verdana, sans-serif'; ctx.fillStyle = '#d9c9a3';
  ctx.fillText(s.selected ? 'Carrying: ' + ITEMS[s.selected].name + ' — click a hotspot to use it' : 'Click an item, then click where it belongs', 520, INV_Y + 36);
  ctx.fillText('Keys 1–3 pick items · Esc pauses · M mutes', 520, INV_Y + 64);
  for (const slot of inventorySlots(s)) {
    const sel = s.selected === slot.id;
    ctx.fillStyle = sel ? '#5a3d1c' : '#2e2010';
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 10); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd76a' : '#8a6d3b'; ctx.lineWidth = sel ? 3 : 1.5;
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 10); ctx.stroke();
    drawItemIcon(ctx, slot.id, slot.x + slot.w / 2, slot.y + 38, 1.5, t);
    ctx.fillStyle = PALETTE.hudText; ctx.font = 'bold 13px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(ITEMS[slot.id].name, slot.x + slot.w / 2, slot.y + 78);
  }
  // Empty slots hint at the third find.
  if (s.inventory.length < 3) {
    const x = 150 + s.inventory.length * 116;
    ctx.strokeStyle = 'rgba(138,109,59,0.6)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 1.5;
    rr(ctx, x, INV_Y + 14, 104, 92, 10); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(217,201,163,0.7)'; ctx.font = '13px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('empty', x + 52, INV_Y + 60);
  }
}

function drawDialogue(ctx, s) {
  const x = 48, y = 438, w = VIEW.width - 96, h = 76;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(ctx, x + 4, y + 5, w, h, 14); ctx.fill();
  ctx.fillStyle = PALETTE.bubble; rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.bubbleBorder; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 14); ctx.stroke();
  // Tail pointing up toward Mira, who stands at x=500.
  ctx.fillStyle = PALETTE.bubble;
  ctx.beginPath(); ctx.moveTo(492, y + 2); ctx.lineTo(512, y - 10); ctx.lineTo(532, y + 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5f1c'; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s.speaker + ' — clockmaker of Emberwick', x + 20, y + 22);
  ctx.fillStyle = PALETTE.ink; ctx.font = '19px Georgia, serif';
  const lines = wrapText(ctx, s.dialogue, w - 40);
  lines.slice(0, 2).forEach((ln, i) => ctx.fillText(ln, x + 20, y + 48 + i * 24));
}

function drawBurst(ctx, s) {
  if (s.burst <= 0) return;
  const c = HOTSPOTS.clock;
  const g = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, 420);
  g.addColorStop(0, `rgba(255, 214, 106, ${0.5 * s.burst})`);
  g.addColorStop(1, 'rgba(255, 214, 106, 0)');
  ctx.fillStyle = g; ctx.fillRect(0, HUD_H, VIEW.width, INV_Y - HUD_H);
}

function drawDust(ctx, t) {
  for (const d of DUST) {
    const y = d.y + Math.sin(t * d.s + d.p) * 8;
    ctx.fillStyle = 'rgba(255, 233, 168, 0.35)';
    ctx.beginPath(); ctx.arc(d.x, y, d.r, 0, 6.29); ctx.fill();
  }
  for (const g of GRAIN) {
    ctx.fillStyle = `rgba(0,0,0,${g.a})`;
    ctx.fillRect(g.x, g.y, 1.5, 1.5);
  }
}

// ---------------------------------------------------------------- screens

function drawTitle(ctx, s, t) {
  drawScene(ctx, s, t, false);
  ctx.fillStyle = PALETTE.dim; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('LANTERNFALL', VIEW.width / 2, 150);
  ctx.fillStyle = PALETTE.cream; ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('A point-and-click lantern mystery in the clockmaker’s attic', VIEW.width / 2, 200);
  ctx.font = '18px Verdana, sans-serif'; ctx.fillStyle = '#d9c9a3';
  ctx.fillText('One attic · Three glowing hotspots · Two relics · One midnight deadline', VIEW.width / 2, 240);
  ctx.fillText('Click a hotspot to look. Click an item, then a hotspot, to use it.', VIEW.width / 2, 268);
  const b = buttonRects(s);
  drawButton(ctx, b.titlePlay, 'Begin the Night', true);
  drawButton(ctx, b.titleHow, 'How to Play', false);
  const best = loadBest();
  if (best) {
    ctx.fillStyle = '#d9c9a3'; ctx.font = '15px Verdana, sans-serif';
    ctx.fillText('Best run: ' + fmtTime(best.elapsedMs) + ' · ' + best.clicks + ' clicks', VIEW.width / 2, 600);
  }
}

function drawButton(ctx, r, label, primary) {
  ctx.fillStyle = primary ? '#d9a441' : '#3a2a18';
  rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
  ctx.strokeStyle = primary ? '#f2c96b' : '#8a6d3b'; ctx.lineWidth = 2;
  rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
  ctx.fillStyle = primary ? '#241608' : PALETTE.hudText;
  ctx.font = 'bold 19px Verdana, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
}

function drawHowTo(ctx, s) {
  ctx.fillStyle = '#241608'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('How to Play', VIEW.width / 2, 90);
  ctx.fillStyle = PALETTE.cream; ctx.font = '19px Georgia, serif'; ctx.textAlign = 'left';
  const rows = [
    '1. Click a glowing hotspot to look at it — Mira will tell you what she sees.',
    '2. Click an item in your satchel to carry it, then click a hotspot to use it there.',
    '3. Keys 1–3 pick items. Hovering a hotspot lights it up. Esc pauses. M mutes.',
    '4. Solve the chain: open the drawer, mend the clock, wind it, light the window.',
    '5. The lantern meter is only mood — the game never ends because it runs low.',
  ];
  rows.forEach((row, i) => ctx.fillText(row, 150, 180 + i * 52));
  drawButton(ctx, buttonRects(s).howBack, 'Back', true);
}

function drawPause(ctx, s) {
  ctx.fillStyle = PALETTE.dim; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.cream; ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('Paused', VIEW.width / 2, 200);
  ctx.font = '18px Verdana, sans-serif'; ctx.fillStyle = '#d9c9a3';
  ctx.fillText('The clock waits. The lantern keeps burning.', VIEW.width / 2, 244);
  const b = buttonRects(s);
  drawButton(ctx, b.pauseResume, 'Keep Playing', true);
  drawButton(ctx, b.pauseRestart, 'Start Over', false);
}

function drawWin(ctx, s, t) {
  // Dawn over Emberwick.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#2c3a6e'); sky.addColorStop(0.45, '#e8865a');
  sky.addColorStop(0.7, '#f7c873'); sky.addColorStop(1, '#f9e2a8');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(120, 300, 40, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,233,168,0.4)'; ctx.beginPath(); ctx.arc(120, 300, 68, 0, 6.29); ctx.fill();
  // Sun rays fanning from the rising sun.
  ctx.strokeStyle = 'rgba(255,233,168,0.35)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const a = -0.5 + i * 0.32;
    ctx.beginPath(); ctx.moveTo(120 + Math.cos(a) * 84, 300 + Math.sin(a) * 84); ctx.lineTo(120 + Math.cos(a) * 128, 300 + Math.sin(a) * 128); ctx.stroke();
  }
  // Birds crossing the dawn sky: small paired arcs, drifting with time.
  ctx.strokeStyle = 'rgba(42,28,58,0.75)'; ctx.lineWidth = 2.5;
  for (let i = 0; i < 5; i++) {
    const bx = 300 + i * 150 + Math.sin(t * 0.4 + i) * 12, by = 120 + (i % 3) * 42;
    const flap = Math.sin(t * 6 + i * 1.7) * 4;
    ctx.beginPath(); ctx.arc(bx - 8, by + flap, 8, 3.5, 5.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(bx + 8, by + flap, 8, 3.4, 6.0); ctx.stroke();
  }
  // Town silhouette in three rows: far rooftops pale, near ones dark, so
  // the town has depth instead of one flat cut-out.
  ctx.fillStyle = '#6e4a6e';
  for (const [x, y, w] of [[20, 330, 70], [110, 310, 84], [210, 336, 66], [700, 316, 80], [800, 338, 72], [890, 322, 84]]) {
    ctx.fillRect(x, y, w, VIEW.height - y);
    ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x + w / 2, y - 24); ctx.lineTo(x + w + 5, y); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#472a52';
  for (const [x, y, w] of [[70, 372, 84], [290, 366, 96], [560, 370, 88], [660, 360, 92], [830, 368, 88]]) {
    ctx.fillRect(x, y, w, VIEW.height - y);
    ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x + w / 2, y - 28); ctx.lineTo(x + w + 5, y); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#2a1c3a';
  const roofs = [[40, 420, 90, 120], [150, 380, 110, 160], [280, 430, 80, 110], [380, 390, 120, 150], [520, 430, 90, 110], [630, 380, 110, 160], [760, 420, 100, 120], [880, 400, 100, 140]];
  for (const [x, y, w, h] of roofs) { ctx.fillRect(x, y, w, VIEW.height - y); ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x + w / 2, y - 34); ctx.lineTo(x + w + 6, y); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#ffd76a';
  for (let i = 0; i < 26; i++) ctx.fillRect(60 + (i * 37) % 900, 400 + ((i * 53) % 120), 5, 7);
  // Message panel.
  ctx.fillStyle = 'rgba(20, 12, 4, 0.82)'; rr(ctx, 132, 60, 760, 200, 16); ctx.fill();
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('Dawn over Emberwick', VIEW.width / 2, 116);
  ctx.fillStyle = PALETTE.cream; ctx.font = '20px Georgia, serif';
  const lines = wrapText(ctx, LINES.win, 700);
  lines.forEach((ln, i) => ctx.fillText(ln, VIEW.width / 2, 158 + i * 28));
  // Mira's silhouette at the bottom edge, waving at the dawn she made.
  ctx.fillStyle = '#241231';
  ctx.beginPath(); ctx.arc(906, 566, 15, 0, 6.29); ctx.fill();          // head
  ctx.beginPath(); ctx.arc(906, 548, 9, 0, 6.29); ctx.fill();           // bun
  ctx.beginPath(); ctx.moveTo(888, 640); ctx.lineTo(894, 580); ctx.lineTo(918, 580); ctx.lineTo(924, 640); ctx.closePath(); ctx.fill(); // dress
  ctx.strokeStyle = '#241231'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const wave = Math.sin(t * 5) * 5;
  ctx.beginPath(); ctx.moveTo(916, 584); ctx.lineTo(934, 556 + wave); ctx.stroke(); // raised waving arm
  ctx.beginPath(); ctx.moveTo(896, 584); ctx.lineTo(884, 606); ctx.stroke();
  // Stats panel, tightened so the town shows around it.
  ctx.fillStyle = 'rgba(253, 246, 227, 0.96)'; rr(ctx, 282, 296, 460, 180, 16); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; rr(ctx, 282, 296, 460, 180, 16); ctx.stroke();
  ctx.fillStyle = PALETTE.ink; ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('The Night’s Tally', VIEW.width / 2, 326);
  ctx.font = '19px Verdana, sans-serif'; ctx.textAlign = 'left';
  const st = s.stats;
  ctx.fillText('Time', 326, 360); ctx.fillText(fmtTime(st.elapsedMs), 566, 360);
  ctx.fillText('Clicks', 326, 392); ctx.fillText(String(st.clicks), 566, 392);
  ctx.fillText('Items used', 326, 424); ctx.fillText(String(st.itemsUsed), 566, 424);
  ctx.fillText('Grade', 326, 456); ctx.fillText(s.grade, 566, 456);
  ctx.textAlign = 'center'; ctx.font = 'bold 15px Verdana, sans-serif'; ctx.fillStyle = '#8a5f1c';
  const best = loadBest();
  if (best && best.elapsedMs === st.elapsedMs) ctx.fillText('A new best run!', VIEW.width / 2, 470);
  drawButton(ctx, buttonRects(s).winAgain, 'Play Again', true);
}

// ---------------------------------------------------------------- main paint

function drawScene(ctx, s, t, withOverlays = true) {
  drawWallAndFloor(ctx);
  drawShelves(ctx);
  drawWindow(ctx, s, t);
  drawClock(ctx, s, t);
  drawBench(ctx, s, t);
  drawMira(ctx, s, t);
  drawBurst(ctx, s);
  drawDust(ctx, t);
  if (withOverlays) {
    drawHotspotGlow(ctx, s, t);
    drawDialogue(ctx, s);
  }
}

export function render(ctx, s, t) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (s.screen === 'title') { drawTitle(ctx, s, t); return; }
  if (s.screen === 'howto') { drawHowTo(ctx, s); return; }
  if (s.screen === 'win') { drawWin(ctx, s, t); return; }
  drawScene(ctx, s, t, true);
  drawHUD(ctx, s);
  drawInventory(ctx, s, t);
  if (s.screen === 'pause') drawPause(ctx, s);
}
