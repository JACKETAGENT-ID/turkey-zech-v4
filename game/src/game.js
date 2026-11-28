// Feather Fury — the game itself: phases (title / play / clear / over / win /
// autopilot demo), wave escalation, scoring, lives, and the fixed-timestep
// loop that makes every seeded run byte-deterministic.
import { makeRng, range } from './rng.js';
import { makeArena } from './arena.js';
import { makeTurkey, turkeyStep, turkeyDash } from './turkey.js';
import { makeHazards, hazardsStep, ventHurts } from './hazards.js';
import { makePickups, pickupsStep } from './pickups.js';
import { autopilotMove } from './autopilot.js';
import { render } from './render.js';
import { consume } from './input.js';
import {
  sfxGobble, sfxPickup, sfxGolden, sfxHurt, sfxDash,
  sfxWaveHorn, sfxCaught, sfxEscape, unlockAudio, toggleMute,
} from './audio.js';

export const STEP = 1 / 60;
export const WAVE_DURATION = 30;
export const WAVES_TO_ESCAPE = 5;

export function makeWorld(seed) {
  const rng = makeRng(seed);
  const leaves = [];
  const colors = ['#c96a2e', '#d9a441', '#a34d1f', '#e8b34b'];
  for (let i = 0; i < 46; i++) {
    leaves.push({
      x: range(rng, 60, 1220), y: range(rng, 60, 660),
      rot: range(rng, 0, Math.PI * 2), color: colors[i % colors.length],
    });
  }
  const world = {
    seed, rng, time: 0, phase: 'title', blinkOn: true, blinkT: 0,
    arena: makeArena(rng),
    turkey: makeTurkey(),
    hazards: makeHazards(),
    pickups: makePickups(rng),
    leaves,
    score: 0, wave: 1, lives: 3, feed: 0, feedTotal: 0,
    waveTimeLeft: WAVE_DURATION, waveDuration: WAVE_DURATION,
    banner: null, bannerT: 0, lastBonus: 0,
    popups: [], shakeT: 0, clearT: 0, auto: false,
    stats: { dashes: 0, hits: 0, wavesCleared: 0 },
  };
  return world;
}

export function startWave(world) {
  world.waveTimeLeft = WAVE_DURATION;
  world.banner = `WAVE ${world.wave}`;
  world.bannerT = 2.0;
  sfxWaveHorn();
}

export function startGame(world) {
  const seed = world.seed;
  const fresh = makeWorld(seed);
  // Keep the same object identity for the renderer; copy fresh state in.
  for (const k of Object.keys(fresh)) world[k] = fresh[k];
  world.phase = 'play';
  startWave(world);
  sfxGobble();
}

function hurtTurkey(world, cause) {
  const t = world.turkey;
  if (t.invulnT > 0 || (world.phase !== 'play' && world.phase !== 'auto')) return;
  world.lives -= 1;
  world.stats.hits += 1;
  t.invulnT = 1.6;
  world.shakeT = 0.3;
  sfxHurt();
  world.popups.push({ label: cause === 'net' ? 'NETTED!' : cause === 'dog' ? 'BITTEN!' : cause === 'steam' ? 'SCALDED!' : 'SLICED!', x: t.x, y: t.y - 40, ttl: 1.2 });
  if (world.lives <= 0) {
    world.phase = 'over';
    sfxCaught();
  }
}

function handleEvents(world, events) {
  for (const ev of events) {
    if (ev.type === 'feed') {
      world.score += 100; world.feed += 1; world.feedTotal += 1;
      world.popups.push({ label: '+100', x: ev.x, y: ev.y - 20, ttl: 0.9 });
      sfxPickup();
    } else if (ev.type === 'golden') {
      world.score += 500;
      world.turkey.speedBoostT = 3;
      world.popups.push({ label: '+500 GOLDEN CORN!', x: ev.x, y: ev.y - 20, ttl: 1.2 });
      sfxGolden();
    } else if (ev.type === 'netHit') hurtTurkey(world, 'net');
    else if (ev.type === 'dogHit') hurtTurkey(world, 'dog');
    else if (ev.type === 'knifeHit') hurtTurkey(world, 'knife');
    // steam / bark / throw / steamWarn are audio/visual only.
  }
}

// One fixed 1/60s step. Pure function of (world, input) — no Date, no Math.random.
export function stepWorld(world, input, dt) {
  world.time += dt;
  world.blinkT += dt;
  if (world.blinkT > 0.55) { world.blinkT = 0; world.blinkOn = !world.blinkOn; }
  if (world.bannerT > 0) {
    world.bannerT -= dt;
    if (world.bannerT <= 0) world.banner = null;
  }
  for (const p of world.popups) { p.ttl -= dt; p.y -= 24 * dt; }
  world.popups = world.popups.filter((p) => p.ttl > 0);
  if (world.shakeT > 0) world.shakeT -= dt;

  if (consume(input, 'muteQueued')) toggleMute();

  if (world.phase === 'title') {
    // 'A' starts the autopilot demo; Enter/click starts a human game.
    if (consume(input, 'autoQueued')) {
      startGame(world);
      world.auto = true;
      world.phase = 'auto';
      return;
    }
    if (consume(input, 'startQueued') || input.pointerDown) {
      unlockAudio();
      startGame(world);
      return;
    }
    return;
  }

  if (world.phase === 'over' || world.phase === 'win') {
    if (consume(input, 'restartQueued') || consume(input, 'startQueued') || input.pointerDown) {
      unlockAudio();
      startGame(world);
    }
    return;
  }

  if (world.phase === 'clear') {
    world.clearT -= dt;
    if (world.clearT <= 0) {
      world.wave += 1;
      world.phase = 'play';
      startWave(world);
    }
    return;
  }

  // --- play / auto ---
  const events = [];
  let mx = 0, my = 0, wantDash = false;
  if (world.auto || world.phase === 'auto') {
    const mv = autopilotMove(world);
    mx = mv.mx; my = mv.my; wantDash = mv.dash;
    if (input && (input.up || input.down || input.left || input.right || input.pointerDown)) {
      world.auto = false; world.phase = 'play';
    }
  } else {
    if (input) {
      if (input.up) my -= 1;
      if (input.down) my += 1;
      if (input.left) mx -= 1;
      if (input.right) mx += 1;
      if (input.pointerDown) {
        const dx = input.pointerX - world.turkey.x, dy = input.pointerY - world.turkey.y;
        const d = Math.hypot(dx, dy);
        if (d > 24) { mx = dx / d; my = dy / d; }
      }
      wantDash = consume(input, 'dashQueued');
    }
  }
  if (wantDash && turkeyDash(world.turkey, world.time)) {
    world.stats.dashes += 1;
    sfxDash();
  }
  turkeyStep(world.turkey, mx, my, dt, world.arena);
  hazardsStep(world.hazards, world.turkey, dt, world.rng, world.wave, world.arena, events);
  pickupsStep(world.pickups, world.turkey, dt, world.rng, world.wave, events);
  for (const v of world.arena.vents) {
    if (ventHurts(v, world.turkey)) hurtTurkey(world, 'steam');
  }
  handleEvents(world, events);

  world.waveTimeLeft -= dt;
  if ((world.phase === 'play' || world.phase === 'auto') && world.waveTimeLeft <= 0) {
    const bonus = 250 + world.wave * 100;
    world.score += bonus;
    world.lastBonus = bonus;
    world.stats.wavesCleared += 1;
    if (world.wave >= WAVES_TO_ESCAPE) {
      world.phase = 'win';
      sfxEscape();
    } else {
      world.phase = 'clear';
      world.clearT = 2.6;
    }
  }
}

// --- bootstrap ---------------------------------------------------------------
export function boot(canvas, statusEl) {
  const params = new URLSearchParams(location.search);
  const seed = parseInt(params.get('seed') || '1', 10) || 1;
  const world = makeWorld(seed);
  const shot = params.get('shot');
  const auto = params.get('auto') === '1';

  if (shot) {
    // Deterministic staged scenes for screenshots (see shots.js).
    import('./shots.js').then((m) => m.stageShot(world, shot));
  } else if (auto) {
    world.auto = true;
    world.phase = 'auto';
    startWave(world);
  }

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (!world.frozen) {
      acc += elapsed;
      let n = 0;
      while (acc >= STEP && n < 5) {
        stepWorld(world, window.__ffInput, STEP);
        acc -= STEP;
        n++;
      }
      if (n === 5) acc = 0;
    }
    const ctx = canvas.getContext('2d');
    ctx.save();
    if (world.shakeT > 0) {
      // Deterministic shake from the clock, never Math.random().
      const s = world.shakeT * 3;
      ctx.translate(Math.sin(world.time * 91) * 8 * s, Math.cos(world.time * 113) * 8 * s);
    }
    render(ctx, world);
    ctx.restore();
    if (statusEl) {
      statusEl.textContent = `Feather Fury — ${world.phase}, score ${world.score}, wave ${world.wave}, lives ${world.lives}`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return world;
}
