// LANTERNFALL — audio.js
// One clear job: every sound the game makes, synthesized live with WebAudio.
// No audio files, no downloads: clock ticks, chimes, a music-box loop and
// the soft thock of a drawer, all built from plain oscillators.

let ctx = null;
let musicTimer = null;
let musicStep = 0;
let muted = false;

// A gentle music-box phrase, in A minor, looping every eight notes.
const MELODY = [
  [880.0, 0.5], [659.25, 0.5], [523.25, 0.5], [659.25, 0.5],
  [783.99, 0.5], [659.25, 0.5], [587.33, 0.5], [523.25, 1.0],
];

export function ensureAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  } catch { ctx = null; }
}

export function resumeAudio() {
  ensureAudio();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function setMuted(m) {
  muted = m;
  if (muted) stopMusic();
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  } catch { /* audio is garnish; never let it break the game */ }
}

export function playClick() { tone(1200, 0.06, 'triangle', 0.08); }
export function playTick() { tone(950, 0.05, 'square', 0.05); tone(620, 0.04, 'square', 0.04, 0.07); }
export function playUnlock() { tone(520, 0.09, 'triangle', 0.12); tone(780, 0.12, 'triangle', 0.12, 0.08); }
export function playChime() { tone(1046.5, 0.5, 'sine', 0.14); tone(1318.5, 0.6, 'sine', 0.12, 0.1); }
export function playSuccess() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.5, 'sine', 0.13, i * 0.11));
}
export function playDawn() {
  [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.9, 'sine', 0.11, i * 0.14));
}
export function playWrong() { tone(220, 0.14, 'sine', 0.09, 0, 180); }

function musicStepFn() {
  if (!ctx || muted) return;
  const [freq, beats] = MELODY[musicStep % MELODY.length];
  tone(freq, beats * 0.9, 'sine', 0.05);
  tone(freq * 2, beats * 0.5, 'sine', 0.015);
  musicStep += 1;
}

export function startMusic() {
  ensureAudio();
  if (!ctx || musicTimer) return;
  musicTimer = setInterval(musicStepFn, 520);
}

export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
