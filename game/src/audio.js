// Feather Fury — tiny synthesized sound effects. No audio files at all:
// every effect is a short WebAudio oscillator/noise burst built at runtime,
// so the game ships zero sound assets and makes zero network requests.
// The context is created lazily on the first real user gesture; screenshot
// mode never creates one, so headless renders stay silent and error-free.
let ctx = null;
let muted = false;
let noiseBuf = null;

export function audioUnlocked() { return ctx !== null; }
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

export function unlockAudio() {
  if (ctx || typeof window === 'undefined') return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const len = ctx.sampleRate * 0.5;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  } catch (_e) { ctx = null; }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  } catch (_e) { /* audio is cosmetic; never break the game */ }
}

function noise(dur, vol, filterFreq) {
  if (!ctx || muted || !noiseBuf) return;
  try {
    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = filterFreq || 1200; f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.15, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(ctx.destination);
    src.start(t0); src.stop(t0 + dur + 0.02);
  } catch (_e) { /* cosmetic */ }
}

// The turkey's signature gobble: two quick descending clucks.
export function sfxGobble() { tone(520, 0.09, 'square', 0.10, 300); setTimeout(() => tone(430, 0.12, 'square', 0.10, 240), 90); }
export function sfxPickup() { tone(880, 0.08, 'sine', 0.14, 1320); }
export function sfxGolden() { tone(660, 0.1, 'sine', 0.14, 990); setTimeout(() => tone(990, 0.14, 'sine', 0.14, 1480), 90); }
export function sfxHurt() { tone(220, 0.25, 'sawtooth', 0.16, 70); noise(0.2, 0.12, 500); }
export function sfxDash() { noise(0.16, 0.10, 2400); }
export function sfxSteam() { noise(0.5, 0.16, 900); }
export function sfxBark() { tone(180, 0.08, 'square', 0.14, 120); setTimeout(() => tone(160, 0.09, 'square', 0.14, 110), 110); }
export function sfxThrow() { tone(700, 0.12, 'triangle', 0.08, 300); }
export function sfxWaveHorn() { tone(392, 0.22, 'triangle', 0.14, 392); setTimeout(() => tone(523, 0.3, 'triangle', 0.14, 523), 200); }
export function sfxCaught() { tone(330, 0.3, 'sawtooth', 0.15, 110); setTimeout(() => tone(220, 0.5, 'sawtooth', 0.15, 55), 280); }
export function sfxEscape() {
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.13, f), i * 130));
}
