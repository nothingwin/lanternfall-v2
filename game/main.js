// LANTERNFALL — main.js
// One clear job: booting the game. Builds the state, wires input, runs the
// frame loop, and poses the staged screenshot scenes when ?shot= is given.

import { VIEW } from './config.js';
import { freshState } from './state.js';
import { tickWorld } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const state = freshState();
attachInput(canvas, state);

// Staged screenshot mode: ?shot=1..4 poses a peak moment, no title screen.
const shot = Number(new URLSearchParams(location.search).get('shot'));
if (shot >= 1 && shot <= 4) applyShot(state, shot);

// Test hook: the playtest script reads the live state through this.
window.__lanternfall = state;

let last = performance.now();
function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  tickWorld(state, dt);
  render(ctx, state, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
