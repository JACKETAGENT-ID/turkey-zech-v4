// Feather Fury — the hazards. Four different threats, each telegraphed so a
// narrow escape stays fair:
//   farmer  — stalks the turkey, then sweeps his net in an arc (telegraph ring)
//   farm dog — crouches, barks a warning line, then charges in a straight line
//   steam vents — grate rattles, then a column of oven steam blasts upward
//   knives — thrown from the cookhouse door at the turkey's position (with lead)
import { clamp, dist2, len, range } from './rng.js';
import { clampToArena, resolveBale } from './arena.js';
import { sfxBark, sfxSteam, sfxThrow } from './audio.js';

export function makeHazards() {
  return {
    farmer: { x: 640, y: 130, r: 24, speed: 118, sweepT: 2.2, sweeping: 0, sweepAngle: 0, coolT: 0 },
    dog: { x: 140, y: 620, r: 20, state: 'prowl', t: 2.5, ax: 0, ay: 0, speed: 0 },
    knives: [],
    knifeTimer: 3.0,
  };
}

// --- farmer ---------------------------------------------------------------
function farmerStep(f, turkey, dt, arena, wave, events) {
  if (f.sweeping > 0) {
    f.sweeping -= dt;
    if (f.sweeping <= 0) {
      // Net connects at the end of the swing.
      const d2 = dist2(f.x, f.y, turkey.x, turkey.y);
      if (d2 < (f.r + 74) * (f.r + 74)) events.push({ type: 'netHit' });
      f.coolT = 1.1;
    }
    return;
  }
  if (f.coolT > 0) { f.coolT -= dt; return; }
  // Stalk: move toward the turkey, a touch slower than the turkey's run.
  const dx = turkey.x - f.x, dy = turkey.y - f.y;
  const d = len(dx, dy) || 1;
  const sp = f.speed + wave * 7;
  f.x += (dx / d) * sp * dt;
  f.y += (dy / d) * sp * dt;
  clampToArena(f);
  for (const b of arena.bales) resolveBale(f, b);
  f.sweepT -= dt;
  if (f.sweepT <= 0 && d < 170) {
    f.sweeping = 0.55; // telegraph: net raised, ring flashes
    f.sweepAngle = Math.atan2(dy, dx);
    f.sweepT = 2.4 - Math.min(0.9, wave * 0.12);
  }
}

// --- farm dog ---------------------------------------------------------------
function dogStep(dog, turkey, dt, arena, wave, events) {
  const dx = turkey.x - dog.x, dy = turkey.y - dog.y;
  const d = len(dx, dy) || 1;
  if (dog.state === 'prowl') {
    dog.t -= dt;
    dog.x += (dx / d) * 96 * dt;
    dog.y += (dy / d) * 96 * dt;
    clampToArena(dog);
    for (const b of arena.bales) resolveBale(dog, b);
    if (dog.t <= 0 && d < 520) {
      dog.state = 'aim'; dog.t = 0.55;
      dog.ax = dx / d; dog.ay = dy / d;
      events.push({ type: 'bark' });
      sfxBark();
    }
  } else if (dog.state === 'aim') {
    dog.t -= dt;
    // Re-aim slightly while crouching — the turkey can still juke.
    dog.ax = dog.ax * 0.92 + (dx / d) * 0.08;
    dog.ay = dog.ay * 0.92 + (dy / d) * 0.08;
    const m = len(dog.ax, dog.ay) || 1;
    dog.ax /= m; dog.ay /= m;
    if (dog.t <= 0) { dog.state = 'charge'; dog.speed = 520 + wave * 22; dog.t = 0.62; }
  } else if (dog.state === 'charge') {
    dog.t -= dt;
    dog.x += dog.ax * dog.speed * dt;
    dog.y += dog.ay * dog.speed * dt;
    clampToArena(dog);
    if (dist2(dog.x, dog.y, turkey.x, turkey.y) < (dog.r + 19) * (dog.r + 19)) {
      events.push({ type: 'dogHit' });
      dog.state = 'rest'; dog.t = 1.4;
    }
    if (dog.t <= 0 || dog.x <= 70 || dog.x >= 1210 || dog.y <= 70 || dog.y >= 650) {
      dog.state = 'rest'; dog.t = 1.3;
    }
  } else { // rest — panting, harmless, then prowls again
    dog.t -= dt;
    if (dog.t <= 0) { dog.state = 'prowl'; dog.t = 2.2 - Math.min(1.0, wave * 0.15); }
  }
}

// --- steam vents ------------------------------------------------------------
// Cycle: idle (seeded offset) -> warn 0.6s (rattle) -> blast 1.0s (hurts) -> idle.
export function ventStep(vent, dt, wave, events) {
  vent.t -= dt;
  if (vent.state === 'idle' && vent.t <= 0) {
    vent.state = 'warn'; vent.t = 0.6; events.push({ type: 'steamWarn' });
  } else if (vent.state === 'warn' && vent.t <= 0) {
    vent.state = 'blast'; vent.t = 1.0;
    events.push({ type: 'steam' }); sfxSteam();
  } else if (vent.state === 'blast' && vent.t <= 0) {
    vent.state = 'idle'; vent.t = Math.max(1.1, 3.4 - wave * 0.3);
  }
}

export function ventHurts(vent, turkey) {
  return vent.state === 'blast' && dist2(vent.x, vent.y, turkey.x, turkey.y) < (vent.r + 14) * (vent.r + 14);
}

// --- knives -----------------------------------------------------------------
function knifeStep(h, turkey, dt, rng, wave, arena, events) {
  h.knifeTimer -= dt;
  if (h.knifeTimer <= 0) {
    const count = wave >= 3 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const sx = arena.cookhouse.x + range(rng, -70, 70);
      const sy = arena.cookhouse.y + 14;
      // Aim at where the turkey is heading, with a little spread.
      const lead = 0.35 + rng() * 0.25;
      const tx = turkey.x + turkey.vx * lead + range(rng, -30, 30);
      const ty = turkey.y + turkey.vy * lead + range(rng, -30, 30);
      const dx = tx - sx, dy = ty - sy;
      const d = len(dx, dy) || 1;
      const sp = 430 + wave * 18;
      h.knives.push({ x: sx, y: sy, vx: (dx / d) * sp, vy: (dy / d) * sp, rot: Math.atan2(dy, dx), spin: range(rng, 6, 12) });
    }
    events.push({ type: 'throw' }); sfxThrow();
    h.knifeTimer = Math.max(1.15, 2.6 - wave * 0.22);
  }
  for (const k of h.knives) {
    k.x += k.vx * dt; k.y += k.vy * dt; k.rot += k.spin * dt;
    if (dist2(k.x, k.y, turkey.x, turkey.y) < 24 * 24) {
      events.push({ type: 'knifeHit', knife: k });
      k.dead = true;
    }
    if (k.x < 20 || k.x > 1260 || k.y < 20 || k.y > 700) k.dead = true;
  }
  h.knives = h.knives.filter((k) => !k.dead);
}

export function hazardsStep(h, turkey, dt, rng, wave, arena, events) {
  farmerStep(h.farmer, turkey, dt, arena, wave, events);
  dogStep(h.dog, turkey, dt, arena, wave, events);
  for (const v of arena.vents) ventStep(v, dt, wave, events);
  knifeStep(h, turkey, dt, rng, wave, arena, events);
}
